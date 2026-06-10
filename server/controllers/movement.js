// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const { StatusCodes } = require('http-status-codes');
const MovementChunk = require('../models/MovementChunk');
const mongoose = require('mongoose');
const {
  createPeriodData,
  fillPeriodData,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
} = require('../utils');
const dayjs = require('dayjs');

const default_select = '-positions';

const getMovementChunks = async (req, res) => {
  const { companyId, robotId, envId } = req.params;
  const query = {};

  const sortObjIn = safeParse(req.query.sort, { startDate: -1 });
  const sortObj = { ...sortObjIn };
  if ('serialNumber' in sortObj && !('robot.serialNumber' in sortObj)) {
    sortObj['robot.serialNumber'] = sortObj.serialNumber;
    delete sortObj.serialNumber;
  }

  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;
  const isPaged = Boolean(req.query.page && req.query.perPage);

  const ignorePositions = req.query.ignorePositions || true; // как у тебя: по умолчанию true
  const exclude = {};
  if (!ignorePositions && typeof default_select === 'string') {
    for (const token of default_select.split(' ')) {
      if (token && token.startsWith('-')) exclude[token.slice(1)] = 0;
    }
  }

  if (companyId) query.company = toObjectId(companyId);
  if (robotId) query.robot = toObjectId(robotId);
  if (envId) query.environment = toObjectId(envId);

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.robotId) query.robot = toObjectId(filter.robotId);
  if (filter.companyId) query.company = toObjectId(filter.companyId);
  if (filter.dateFrom) {
    const d = new Date(filter.dateFrom);
    if (!Number.isNaN(d.getTime())) {
      query.startDate = { ...(query.startDate || {}), $gte: d };
    }
  }
  if (filter.dateTo) {
    const d = new Date(filter.dateTo);
    if (!Number.isNaN(d.getTime())) {
      query.startDate = { ...(query.startDate || {}), $lte: d };
    }
  }

  const pipeline = [
    { $match: query },
    {
      $lookup: {
        from: 'companies',
        let: { id: '$company' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, name: 1 } },
        ],
        as: 'company',
      },
    },
    { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'environments',
        let: { id: '$environment' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, name: 1 } },
        ],
        as: 'environment',
      },
    },
    { $unwind: { path: '$environment', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'robots',
        let: { id: '$robot' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, serialNumber: 1 } },
        ],
        as: 'robot',
      },
    },
    { $unwind: { path: '$robot', preserveNullAndEmptyArrays: true } },
    { $sort: { ...sortObj, _id: 1 } },
  ];

  if (isPaged) {
    pipeline.push({ $skip: skip }, { $limit: perPage });
  }

  if (!ignorePositions && Object.keys(exclude).length) {
    pipeline.push({ $project: { ...exclude } });
  }

  let movementChunks = await MovementChunk.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await MovementChunk.countDocuments(query);

  if (typeof MovementChunk.populateArray === 'function') {
    const restPopulate = MovementChunk.populateArray().filter(
      (p) => !['robot', 'company', 'environment'].includes(p.path)
    );
    if (restPopulate.length) {
      await MovementChunk.populate(movementChunks, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ movementChunks, total });
};

const getMovementChunkById = async (req, res) => {
  const { movementChunkId } = req.params;
  const chunk = await MovementChunk.findById(movementChunkId)
    .select(default_select)
    .populate(MovementChunk.populateArray());
  res.status(StatusCodes.OK).json(chunk);
};

const getChunkPositions = async (req, res) => {
  const { movementChunkId, robotId } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.perPage) || 10;

  const matchObj = movementChunkId
    ? { _id: new mongoose.Types.ObjectId(movementChunkId) }
    : { robot: new mongoose.Types.ObjectId(robotId) };

  const [chunk] = await MovementChunk.aggregate([
    { $match: matchObj },
    {
      $project: {
        total: { $size: '$positions' },
        positions: { $slice: ['$positions', limit * (page - 1), limit] },
      },
    },
  ]).exec();

  if (chunk) {
    return res
      .status(StatusCodes.OK)
      .json({ positions: chunk.positions, total: chunk.total });
  } else {
    return res
      .status(StatusCodes.NOT_FOUND)
      .json({ msg: 'Movement Chunk positions not found' });
  }
};

const getDistanceDash = async (req, res) => {
  const { companyId, robotId } = req.params;
  const { period = '7-days' } = req.query;
  const { data: emptyData, periodQuery } = createPeriodData({
    period,
    field: 'startDate',
  });
  const query = { ...periodQuery };
  if (companyId) query.company = companyId;
  if (robotId) query.robot = robotId;

  const movementChunks = await MovementChunk.find(query).select(
    '_id startDate dist'
  );
  const data = fillPeriodData({
    emptyData,
    field: 'startDate',
    elements: movementChunks,
    period,
    incrementField: 'dist',
  });

  res.status(StatusCodes.OK).json(data);
};

const getDistanceWeeklyDash = async (req, res) => {
  const { companyId, robotId } = req.params;
  const period = '7-days';
  const query = {};
  if (companyId) query.company = companyId;
  if (robotId) query.robot = robotId;

  const dp = period.split('-', 2);
  let d;

  const daysBack = parseInt(dp[0]);
  d = dayjs()
    .startOf('day')
    .subtract(daysBack - 1, 'day');
  query.startedAt = { $gte: d.$d };

  const movementChunks = await MovementChunk.find(query).select(
    '_id startDate dist'
  );
  const data = [];

  for (let i = 0; i < daysBack; i++) {
    const cd = d.add(i, 'day');
    const count = movementChunks?.filter((chunk) =>
      dayjs(chunk.startDate).isSame(cd.startOf('day'))
    );
    data.push(count?.length);
  }
  res.status(StatusCodes.OK).json(data);
};

module.exports = {
  getMovementChunks,
  getMovementChunkById,
  getChunkPositions,
  getDistanceDash,
};
