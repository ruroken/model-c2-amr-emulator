// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const LowLevelAudit = require('../models/LowLevelAudit');
const { StatusCodes } = require('http-status-codes');
const ServiceSchedule = require('../models/ServiceSchedule');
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

  let lowLevelAudit = await LowLevelAudit.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await LowLevelAudit.countDocuments(query);

  if (typeof LowLevelAudit.populateArray === 'function') {
    const restPopulate = LowLevelAudit.populateArray().filter(
      (p) => p.path !== 'robot'
    );
    if (restPopulate.length) {
      await LowLevelAudit.populate(lowLevelAudit, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ lowLevelAudit, total });
};

const createLowAudit = async (req, res) => {
  const { body } = req;

  const lowLevelAudit = new LowLevelAudit(body);

  await lowLevelAudit.save();
  await lowLevelAudit.populate(LowLevelAudit.populateArray());

  res.status(StatusCodes.CREATED).json(lowLevelAudit);
};

module.exports = {
  getAllAudits,
  createLowAudit,
};
