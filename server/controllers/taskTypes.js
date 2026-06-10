// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');

const TaskType = require('../models/TaskType');
const Robot = require('../models/Robot');
const { handlerRequestFilterQuery, createSafeRegexQuery } = require('../utils');

const getAllTaskTypes = async (req, res) => {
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
  if (filter.description) {
    const descriptionQuery = createSafeRegexQuery('description', filter.description, 200);
    if (descriptionQuery) query.description = descriptionQuery;
  }
  if (filter.btTemplate) {
    const btTemplateQuery = createSafeRegexQuery('btTemplate', filter.btTemplate, 200);
    if (btTemplateQuery) query.btTemplate = btTemplateQuery;
  }

  const qs = TaskType.find(query);
  if (req.query.for === 'select') {
    qs.select('_id name');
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
  const taskTypes = await qs.exec();
  //console.log(taskTypes)
  res
    .status(StatusCodes.OK)
    .json({ taskTypes, total: await TaskType.countDocuments() });
};

const getById = async (req, res) => {
  const id = req.params.ttypeId;
  const taskType = await TaskType.findOne({ _id: id }).select('-__v');
  if (!taskType) {
    throw new CustomError.BadRequestError(`Task Types with id ${id} not found`);
  }
  res.status(StatusCodes.OK).json(taskType);
};

const createTaskType = async (req, res) => {
  const taskType = new TaskType(req.body);
  taskType.__user = req.user.forAudit();
  await taskType.save();
  res.status(StatusCodes.CREATED).json(taskType);
};

const update = async (req, res) => {
  //console.log(req.body)
  const ttypeId = req.params.ttypeId;
  const { name, description, btTemplate } = req.body;

  const taskType = await TaskType.findOne({ _id: ttypeId });
  if (!taskType) {
    throw new CustomError.BadRequestError(
      `Task Type with id ${ttypeId} not found`
    );
  }
  if (name) taskType.name = name;
  if (description) taskType.description = description;
  if (btTemplate) taskType.btTemplate = btTemplate;

  taskType.__user = req.user.forAudit();
  await taskType.save();
  /// we need to reset routesUpdatedAt fields for all cart in case if behavior tree is changed.
  /// this is not an ideal solustion, but it is fine for now
  await Robot.updateMany(
    {}, // Filter: empty object matches all documents
    { $set: { routesUpdatedAt: new Date() } } // Update operation: set the field to the current date
  )
  res.status(StatusCodes.OK).json(taskType);
};

module.exports = {
  getAllTaskTypes,
  createTaskType,
  getById,
  update,
};
