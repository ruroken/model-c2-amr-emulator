// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const Workspace = require('../models/Workspace');
const Environment = require('../models/Environment');
const Robot = require('../models/Robot');
const Company = require('../models/Company');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const logger = require('../logger');
const {
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');

const getAllWorkspaces = async (req, res) => {
  const { envId } = req.params;
  const query = {};

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const isSelect = req.query.for === 'select';
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.perPage || 20);
  const isPaged = Boolean(req.query.page && req.query.perPage);
  const skip = (page - 1) * limit;

  if (envId) {
    query.environment = toObjectId(envId);
  }

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.name) {
    const nameQuery = createSafeRegexQuery('name', filter.name, 100);
    if (nameQuery) query.name = nameQuery;
  }
  if (filter.description) {
    const descriptionQuery = createSafeRegexQuery('description', filter.description, 200);
    if (descriptionQuery) query.description = descriptionQuery;
  }
  if (filter.companyId) query.company = toObjectId(filter.companyId);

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
    { $sort: { ...sortObj, _id: 1 } },
  ];

  if (isPaged) {
    pipeline.push({ $skip: skip }, { $limit: limit });
  }

  if (isSelect) {
    pipeline.push({
      $project: { _id: 1, name: 1, company: 1, environment: 1 },
    });
  } else {
    pipeline.push({ $project: { v: 0 } });
  }

  let workspaces = await Workspace.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await Workspace.countDocuments(query);

  if (!isSelect && typeof Workspace.populateArray === 'function') {
    const restPopulate = Workspace.populateArray().filter(
      (p) => !['company', 'environment'].includes(p.path)
    );
    if (restPopulate.length) {
      await Workspace.populate(workspaces, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ workspaces, total });
};

const createWorkspace = async (req, res) => {
  //  console.log(req.body, req.params, req.query)
  let { envId, robotId, btParams, ...body } = req.body;
  envId ||= req.params.envid;
  const env = await Environment.findOne({ _id: envId }).populate(
    Environment.populateArray()
  );
  if (!env) {
    throw new CustomError.BadRequestError(
      `Environment with id ${envId} not found`
    );
  }
  body.environment = env._id;
  const company = await Company.findById(env.company?._id);
  if (company) body.company = company._id;
  if (robotId) {
    const robot = await Robot.findOne({ _id: robotId });
    if (!robot)
      throw new CustomError.BadRequestError(
        `Robot with id ${robotId} not found`
      );
    body.robotPose = robot.status?.pose;
  }

  if (btParams) {
    body.btParams = JSON.parse(btParams);
  }

  // const alreadyExists = await Company.findOne({ name });
  // if (alreadyExists) {
  //   throw new CustomError.BadRequestError('name already exists');
  // }
  const ws = new Workspace(body);
  ws.__user = req.user.forAudit();
  await ws.save();
  await ws.populate(Workspace.populateArray());
  res.status(StatusCodes.CREATED).json(ws);
};

const getById = async (req, res) => {
  //console.log(req.params)
  const id = req.params.wsId;
  const ws = await Workspace.findOne({ _id: id })
    .select('-_v')
    .populate(Workspace.populateArray());
  if (!ws) {
    throw new CustomError.BadRequestError(`Workspace with id ${id} not found`);
  }
  res.status(StatusCodes.OK).json(ws);
};

const update = async (req, res) => {
  //  console.log(req.params, req.body)
  const wsId = req.params.wsId;
  const { description, name, robotId, btParams, areas } = req.body;

  const ws = await Workspace.findOne({ _id: wsId });
  if (!ws) {
    throw new CustomError.BadRequestError(
      `Workspace with id ${wsId} not found`
    );
  }

  if (description) ws.description = description;
  if (name) ws.name = name;
  if (robotId) {
    const robot = await Robot.findOne({ _id: robotId });
    if (!robot)
      throw new CustomError.BadRequestError(
        `Robot with id ${robotId} not found`
      );
    ws.robotPose = robot.status?.pose;
  }
  if (btParams) {
    ws.btParams = JSON.parse(btParams);
  }

  if (!areas || !areas.length) ws.areas = undefined;
  else ws.areas = areas;

  ws.__user = req.user.forAudit();
  await ws.save();
  await ws.populate(Workspace.populateArray());
  res.status(StatusCodes.OK).json(ws);
};

module.exports = {
  getAllWorkspaces,
  createWorkspace,
  getById,
  update,
};
