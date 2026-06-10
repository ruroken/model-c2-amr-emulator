// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');

const RobotModel = require('../models/RobotModel');
const logger = require('../logger');
const { handlerRequestFilterQuery, escapeRegExp, createSafeRegexQuery } = require('../utils');

const getAllRobotTypes = async (req, res) => {
  //console.log(req.params, req.query, req.body)
  const query = {};
  let sort = { createdAt: -1 };
  if (req.query.sort) {
    try {
      sort = JSON.parse(req.query.sort);
    } catch (e) {
      console.error(`Incorrect sort parameter '${req.query.sort}'`);
    }
  }

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.name) {
    const nameQuery = createSafeRegexQuery('name', filter.name, 100);
    if (nameQuery) query.name = nameQuery;
  }
  if (filter.type) query.type = filter.type;
  if (filter.description) {
    const descriptionQuery = createSafeRegexQuery('description', filter.description, 200);
    if (descriptionQuery) query.description = descriptionQuery;
  }

  const qs = RobotModel.find(query);

  if (req.query.for === 'select') {
    qs.select('_id name type');
  } else {
    qs.select('-__v');
  }
  if (req.query.page && req.query.perPage) {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.perPage);
    qs.skip(limit * (page - 1))
      .limit(limit)
      .sort(sort);
  }
  const robotModels = await qs.exec();
  //console.log(robotModels)
  res
    .status(StatusCodes.OK)
    .json({ list: robotModels, total: await RobotModel.countDocuments() });
};

const getById = async (req, res) => {
  const id = req.params.id;

  const robotModel = await RobotModel.findOne({ _id: id }).select('-__v');

  if (!robotModel) {
    throw new CustomError.BadRequestError(`Task Types with id ${id} not found`);
  }

  res.status(StatusCodes.OK).json(robotModel);
};

const createRobotType = async (req, res) => {
  const robotModel = new RobotModel(req.body);

  robotModel.__user = req.user.forAudit();

  await robotModel.save();

  res.status(StatusCodes.CREATED).json(robotModel);
};

const update = async (req, res) => {
  const id = req.params.id;

  const { name, description, version, modelStartDate, modelEndDate, comments } =
    req.body;

  const robotModel = await RobotModel.findOne({ _id: id });

  if (!robotModel) {
    throw new CustomError.BadRequestError(`Task Type with id ${id} not found`);
  }

  if (name) robotModel.name = name;
  if (description) robotModel.description = description;
  if (version) robotModel.version = version;
  if (modelStartDate) robotModel.modelStartDate = modelStartDate;
  if (modelEndDate) robotModel.modelEndDate = modelEndDate;
  if (comments) robotModel.comments = comments;

  robotModel.__user = req.user.forAudit();

  await robotModel.save();

  res.status(StatusCodes.OK).json(robotModel);
};

module.exports = {
  getAllRobotTypes,
  createRobotType,
  getById,
  update,
};
