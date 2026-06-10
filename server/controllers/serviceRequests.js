// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const ServiceRequests = require('../models/ServiceRequests');
const { StatusCodes } = require('http-status-codes');
const Robot = require('../models/Robot');
const { IntervalType, IntervalStatuses } = require('../utils/serviceShedule');
const CustomError = require('../errors');
const ServiceSchedule = require('../models/ServiceSchedule');
const {
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
} = require('../utils');

const getAllServiceRequests = async (req, res) => {
  const query = {};
  const { companyId } = req.params;

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });

  const isPaged = Boolean(req.query.page && req.query.perPage);
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (companyId) query.company = toObjectId(companyId);
  if (filter.companyId) query.company = toObjectId(filter.companyId);
  if (filter?.robotId) query.robot = toObjectId(filter.robotId);
  if (filter?.category) query.category = filter.category;
  if (filter?.company) query.company = filter.company;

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

  let serviceRequests = await ServiceRequests.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await ServiceRequests.countDocuments(query);

  if (typeof ServiceRequests.populateArray === 'function') {
    const restPopulate = ServiceRequests.populateArray().filter(
      (p) => !['company', 'environment', 'robot'].includes(p.path)
    );
    if (restPopulate.length) {
      await ServiceRequests.populate(serviceRequests, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ serviceRequests, total });
};

const createServiceRequestsLocal = async (req, res) => {
  const { body } = req;
  const robot = await Robot.findOne({ _id: body.robot });

  body.company = robot.company;

  const serviceRequests = await createServiceRequests(body);

  res.status(StatusCodes.CREATED).json(serviceRequests);
};

const createServiceRequests = async (body) => {
  const serviceRequests = new ServiceRequests(body);

  await serviceRequests.save();
  return serviceRequests.populate(ServiceRequests.populateArray());
};

const updateServiceRequests = async (req, res) => {
  const { requestId } = req.params;
  const { body } = req;

  const robot = await Robot.findOne({ _id: body.robot });

  body.company = robot.company;

  const qs = ServiceRequests.findByIdAndUpdate(requestId, body, {
    new: true,
  }).populate(ServiceRequests.populateArray());

  const serviceRequest = await qs.exec();

  res.status(StatusCodes.OK).json(serviceRequest);
};

const deleteServiceRequests = async (req, res) => {
  try {
    const { requestId } = req.params;
    const deleteRes = await ServiceRequests.findByIdAndDelete(requestId);
    res.status(200).json({ deleteRes });
  } catch (err) {
    throw new CustomError.BadRequestError(
      'Error during service request delete'
    );
  }
};

module.exports = {
  getAllServiceRequests,
  createServiceRequests,
  createServiceRequestsLocal,
  updateServiceRequests,
  deleteServiceRequests,
};
