// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const TaskTemplate = require('../models/TaskTemplate');
const Item = require('../models/Item');
const Workspace = require('../models/Workspace');
const Environment = require('../models/Environment');
const Robot = require('../models/Robot');
const TaskType = require('../models/TaskType');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const dayjs = require('dayjs');
const { TaskStatus } = require('../utils/tasks');
const logger = require('../logger');
const {
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');

const getAllTaskTemplates = async (req, res) => {
  const { companyId, robotId, status } = req.params;
  const query = {};
  if (companyId) query.company = toObjectId(companyId);
  if (robotId) query.robot = toObjectId(robotId);
  if (status) query.status = toObjectId(status);

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;
  const exclude = { __v: 0, events: 0 };

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.companyId) query.company = toObjectId(filter.companyId);
  if (filter.robotId) query.robot = toObjectId(filter.robotId);
  if (filter.ttypeId) query.type = toObjectId(filter.ttypeId);
  if (filter.priority) query.priority = filter.priority;
  if (filter.status) query.status = filter.status;
  if (filter.envId) query.environment = toObjectId(filter.envId);
  if (filter.creatorId) query.creator = toObjectId(filter.creatorId);
  if (filter.descr) {
    const descriptionQuery = createSafeRegexQuery('description', filter.descr, 200);
    if (descriptionQuery) query.description = descriptionQuery;
  }
  if (filter.name) {
    const nameQuery = createSafeRegexQuery('name', filter.name, 100);
    if (nameQuery) query.name = nameQuery;
  }
  //if (query.status && !TaskStatus.All.includes(query.status)) throw new CustomError.BadRequestError(`Task status '${query.status}' is not supported`);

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
    { $sort: { ...sortObj, _id: 1 } },
    { $skip: skip },
    { $limit: perPage },
    { $project: { ...exclude } },
  ];

  let taskTemplates = await TaskTemplate.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await TaskTemplate.countDocuments(query);

  if (typeof TaskTemplate.populateArray === 'function') {
    const restPopulate = TaskTemplate.populateArray().filter(
      (p) => p.path !== 'company'
    );
    if (restPopulate.length) {
      await TaskTemplate.populate(taskTemplates, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ taskTemplates, total });
};

const createTaskTemplate = async (req, res) => {
  //  console.log(req.body, req.params, req.query)
  // const companyId = req.body.companyId || req.params.companyId
  // const company = await Company.findOne({ _id: companyId });
  // if (!company) {
  //   throw new CustomError.BadRequestError(`Company with id ${companyId} not found`);
  // }
  // req.body.company = company._id;

  const { itemId, sourceId, destinationId, ttypeId, ...body } = req.body;

  const taskType = await TaskType.findOne({ _id: ttypeId });
  if (!taskType)
    throw new CustomError.BadRequestError(
      `Task Type with id ${ttypeId} not found`
    );
  body.type = taskType._id;

  const item = await Item.findOne({ _id: itemId });
  if (!item) {
    throw new CustomError.BadRequestError(`Item with id ${itemId} not found`);
  }
  body.item = item._id;
  body.company = item.company;

  let ws = await Workspace.findOne({ _id: sourceId }).populate(
    'environment',
    'company'
  );
  if (!ws) {
    throw new CustomError.BadRequestError(
      `Source Workspace with id ${sourceId} not found`
    );
  }
  const env = ws.environment;
  //console.log(ws.environment.company, item.company)
  if (!item.company.equals(ws.environment.company)) {
    throw new CustomError.BadRequestError(
      `Source Workspace's company and Item's company don't match`
    );
  }
  body.source = ws._id;
  body.environment = env._id;

  ws = await Workspace.findOne({ _id: destinationId }).populate(
    'environment',
    'company'
  );
  if (!ws) {
    throw new CustomError.BadRequestError(
      `Destination Workspace with id ${sourceId} not found`
    );
  }
  if (!ws.environment._id.equals(env._id)) {
    throw new CustomError.BadRequestError(
      `Source and Destination Workspace's environment does not match`
    );
  }
  if (!item.company.equals(ws.environment.company)) {
    throw new CustomError.BadRequestError(
      `Destination Workspace's company and Item's company don't match`
    );
  }
  body.destination = ws._id;
  // if (body.source.equals(body.destination)) {
  //   throw new CustomError.BadRequestError(`Source and Destination Workspaces should be different`);
  // }

  const rcount = await Robot.countDocuments({ environment: env._id });
  body.events = [
    { timestamp: Date.now(), msg: `Task created by ${req.user.username}` },
  ];
  //  console.log('Robots found: ', rcount, 'Env: ', body.destination)
  if (rcount == 1) {
    const robot = await Robot.findOne({ environment: env._id });
    body.robot = robot._id;
    body.status = TaskStatus.Assigned;
    body.events.push({
      timestamp: Date.now(),
      msg: `Assigned to robot ${robot.serialNumber}`,
    });
  }
  const taskTemplate = new TaskTemplate(body);
  taskTemplate.__user = req.user.forAudit();
  await taskTemplate.save();
  await taskTemplate.populate(TaskTemplate.populateArray());
  res.status(StatusCodes.CREATED).json(taskTemplate);
};

const getById = async (req, res) => {
  //console.log(req.params)
  const id = req.params.taskTemplateId;
  const taskTemplate = await TaskTemplate.findOne({ _id: id })
    .select('-_v')
    .populate(TaskTemplate.populateArray());
  if (!taskTemplate) {
    throw new CustomError.BadRequestError(
      `Task Template with id ${id} not found`
    );
  }
  res.status(StatusCodes.OK).json(taskTemplate);
};

const update = async (req, res) => {
  //  console.log(req.query, req.params, req.body)
  const taskTemplateId = req.params.taskTemplateId;
  const {
    ttypeId,
    itemId,
    sourceId,
    destinationId,
    name,
    comments,
    priority,
    robotId,
  } = req.body;

  const taskTemplate = await TaskTemplate.findOne({
    _id: taskTemplateId,
  }).populate(TaskTemplate.populateArray());
  if (!taskTemplate) {
    throw new CustomError.BadRequestError(
      `TaskTemplate with id ${taskTemplateId} not found`
    );
  }
  if (robotId) {
    if (!taskTemplate.robot || !taskTemplate.robot.equals(robotId)) {
      const robot = await Robot.findOne({ _id: robotId });
      if (!robot)
        throw new CustomError.BadRequestError(
          `Robot with id ${robotId} not found`
        );
      if (!taskTemplate.company.equals(robot.company))
        throw new CustomError.BadRequestError(
          `Task's and Robot's company does not match`
        );
      taskTemplate.robot = robot._id;
      taskTemplate.status = TaskStatus.Assigned;
      taskTemplate.events.push({
        timestamp: Date.now(),
        msg: `Assigned to ${robot.serialNumber} by ${req.user.username}`,
      });
    }
  } else {
    if (ttypeId) {
      const tasktype = await TaskType.findOne({ _id: ttypeId });
      if (!tasktype)
        throw new CustomError.BadRequestError(
          `Task Type with id ${ttypeId} not found`
        );
      taskTemplate.type = tasktype._id;
    }
    if (itemId && !taskTemplate.item.equals(itemId)) {
      const item = await Item.findOne({ _id: itemId });
      if (!item)
        throw new CustomError.BadRequestError(
          `Item with id ${itemId} not found`
        );
      if (!taskTemplate.company.equals(item.company))
        throw new CustomError.BadRequestError(
          `Task's and Item's company does not match`
        );
      taskTemplate.item = item._id;
    }
    let env =
      taskTemplate.source?.environment || taskTemplate.destination?.environment;
    if (sourceId && !taskTemplate.source.equals(sourceId)) {
      const ws = await Workspace.findOne({ _id: sourceId }).populate(
        'environment',
        'company'
      );
      if (!ws) {
        throw new CustomError.BadRequestError(
          `Workspace with id ${sourceId} not found`
        );
      }
      env = ws.environment;
      if (!taskTemplate.company.equals(ws.environment.company))
        throw new CustomError.BadRequestError(
          `Task's and Source Workspace's company does not match`
        );
      taskTemplate.source = ws._id;
    }
    if (destinationId && !taskTemplate.destination.equals(destinationId)) {
      const ws = await Workspace.findOne({ _id: destinationId }).populate(
        'environment',
        'company'
      );
      if (!ws) {
        throw new CustomError.BadRequestError(
          `Workspace with id ${destinationId} not found`
        );
      }
      if (!taskTemplate.company.equals(ws.environment.company))
        throw new CustomError.BadRequestError(
          `Task's and Destination Workspace's company does not match`
        );
      if (!ws.environment._id.equals(env._id))
        throw new CustomError.BadRequestError(
          `Source and Destination Workspace's environment does not match`
        );
      // if (taskTemplate.source.equals(ws._id))
      //   throw new CustomError.BadRequestError(`Task's Source and Destination should be different`);
      env = ws.environment;
      taskTemplate.destination = ws._id;
    }
    const rcount = await Robot.countDocuments({ environment: env._id });
    //console.log('Robots found: ', rcount, 'Env: ', env)
    if (rcount === 1) {
      const robot = await Robot.findOne({ environment: env._id });
      if (!taskTemplate.robot || !taskTemplate.robot.equals(robot._id)) {
        taskTemplate.robot = robot._id;
        taskTemplate.status = TaskStatus.Assigned;
        taskTemplate.events.push({
          timestamp: Date.now(),
          msg: `Assigned to robot ${robot.serialNumber}`,
        });
      }
    } else if (rcount === 0) {
      taskTemplate.robot = null;
      taskTemplate.status = TaskStatus.Pending;
    }

    if (comments) taskTemplate.comments = comments;
    if (priority) taskTemplate.priority = priority;
    if (name) taskTemplate.name = name;
  }
  taskTemplate.__user = req.user.forAudit();
  await taskTemplate.save();
  await taskTemplate.populate(TaskTemplate.populateArray());
  res.status(StatusCodes.OK).json(taskTemplate);
};

const deleteTaskTemplate = async (req, res) => {
  const id = req.params.taskTemplateId;
  const deleteRes = await TaskTemplate.findByIdAndDelete(id);
  logger.info(req.params);
  res.status(200).json({ deleteRes });
};

module.exports = {
  getAllTaskTemplates,
  createTaskTemplate,
  deleteTaskTemplate,
  getById,
  update,
};
