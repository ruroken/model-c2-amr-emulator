// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const { StatusCodes } = require('http-status-codes');
const RobotReassignment = require('../models/RobotReassignment');
const {
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
} = require('../utils');

const getRobotReassignments = async (req, res) => {
  const query = {};
  const filter = handlerRequestFilterQuery(req.query.filter);
  const sort = safeParse(req.query.sort, { date: -1 });
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const isPaged = Boolean(req.query.page && req.query.perPage);

  if (filter.robotId) {
    query.robot = toObjectId(filter.robotId);
  }
  if (filter.fromCompanyId) {
    query.fromCompany = toObjectId(filter.fromCompanyId);
  }
  if (filter.toCompanyId) {
    query.toCompany = toObjectId(filter.toCompanyId);
  }
  if (filter.date) {
    const calendarDate = String(filter.date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const start = calendarDate
      ? new Date(
          Number(calendarDate[1]),
          Number(calendarDate[2]) - 1,
          Number(calendarDate[3])
        )
      : new Date(filter.date);
    if (!Number.isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      query.date = { $gte: start, $lt: end };
    }
  }

  const pipeline = [
    { $match: query },
    {
      $lookup: {
        from: 'robots',
        let: { id: '$robot' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, serialNumber: 1, name: 1 } },
        ],
        as: 'robot',
      },
    },
    { $unwind: { path: '$robot', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'companies',
        let: { id: '$fromCompany' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, name: 1 } },
        ],
        as: 'fromCompany',
      },
    },
    { $unwind: { path: '$fromCompany', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'companies',
        let: { id: '$toCompany' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, name: 1 } },
        ],
        as: 'toCompany',
      },
    },
    { $unwind: { path: '$toCompany', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'users',
        let: { username: '$username' },
        pipeline: [
          { $match: { $expr: { $eq: ['$username', '$$username'] } } },
          { $project: { _id: 1, fullname: 1 } },
        ],
        as: 'reassignedBy',
      },
    },
    { $unwind: { path: '$reassignedBy', preserveNullAndEmptyArrays: true } },
    { $sort: { ...sort, _id: 1 } },
  ];

  if (isPaged) {
    pipeline.push(
      { $skip: perPage * (page - 1) },
      { $limit: perPage }
    );
  }

  const [reassignments, total] = await Promise.all([
    RobotReassignment.aggregate(pipeline).collation({
      locale: 'en',
      strength: 1,
    }),
    RobotReassignment.countDocuments(query),
  ]);

  res.status(StatusCodes.OK).json({ reassignments, total });
};

module.exports = { getRobotReassignments };
