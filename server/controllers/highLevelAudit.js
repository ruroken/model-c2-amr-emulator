// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const HighLevelAudit = require('../models/HighLevelAudit');
const { StatusCodes } = require('http-status-codes');
const {
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
} = require('../utils');

const getAllAudits = async (req, res) => {
  const query = {};

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;
  const exclude = { __v: 0 };

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter?.robotId) query.robot = toObjectId(filter.robotId);

  if (filter?.dateFrom && filter?.dateTo) {
    const from = new Date(filter.dateFrom);
    const to = new Date(filter.dateTo);

    query.createdAt = {
      $gte: from,
      $lt: to,
    };
  }

  const pipeline = [
    { $match: query },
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
        from: 'tasks',
        let: { id: '$task' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, name: 1 } },
        ],
        as: 'task',
      },
    },
    { $unwind: { path: '$task', preserveNullAndEmptyArrays: true } },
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
    { $skip: skip },
    { $limit: perPage },
    { $project: { ...exclude } },
  ];

  let highLevelAudit = await HighLevelAudit.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await HighLevelAudit.countDocuments(query);

  if (typeof HighLevelAudit.populateArray === 'function') {
    const restPopulate = HighLevelAudit.populateArray().filter(
      (p) => !['environment', 'robot'].includes(p.path)
    );
    if (restPopulate.length) {
      await HighLevelAudit.populate(highLevelAudit, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ highLevelAudit, total });
};

const createHighAudit = async (req, res) => {
  const { body } = req;

  const highLevelAudit = new HighLevelAudit(body);

  await highLevelAudit.save();
  await highLevelAudit.populate(HighLevelAudit.populateArray());

  res.status(StatusCodes.CREATED).json(highLevelAudit);
};

module.exports = {
  getAllAudits,
  createHighAudit,
};
