// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const Task = require('../models/Task');
const Item = require('../models/Item');
const Workspace = require('../models/Workspace');
const Environment = require('../models/Environment');
const Robot = require('../models/Robot');
const TaskType = require('../models/TaskType');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const dayjs = require('dayjs');
const { TaskStatus } = require('../utils/tasks');
const { robotNotification } = require('../utils/notifications');
const { websocketNotifyRobot } = require('../websockets');

const {
  EventTypes,
  createPeriodData,
  fillPeriodData,
  getEventType,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');
const getHistories = require('../db/audit-trail').getHistories;
const cron = require('node-cron');

const getAllTasks = async (req, res) => {
  //  console.log(req.params, req.query, req.body)
  const { companyId, robotId, status, wsId } = req.params;
  const query = {};
  if (companyId) query.company = toObjectId(companyId);
  if (robotId) query.robot = toObjectId(robotId);
  if (status) query.status = status;
  if (wsId) query.$or = [{ source: wsId }, { destination: wsId }];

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
  if (filter.createdBy) query.createdBy = filter.createdBy;
  if (filter.ws) {
    query.$or = [{ source: filter.ws }, { destination: filter.ws }];
  }
  if (filter.itemId) query.item = toObjectId(filter.itemId);
  if (filter.name) {
    const nameQuery = createSafeRegexQuery('name', filter.name, 100);
    if (nameQuery) query.name = nameQuery;
  }
  if (query.status && !TaskStatus.All.includes(query.status))
    throw new CustomError.BadRequestError(
      `Task status '${query.status}' is not supported`
    );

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

  let tasks = await Task.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await Task.countDocuments(query);

  if (typeof Task.populateArray === 'function') {
    const restPopulate = Task.populateArray().filter(
      (p) => !['company', 'robot'].includes(p.path)
    );
    if (restPopulate.length) {
      await Task.populate(tasks, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ tasks, total });
};

const scheduleTaskStartAt = ({ task, startAt }) => {
  const startAtDate = new Date(startAt);
  if (startAtDate.getTime() < new Date().getTime())
    throw new CustomError.BadRequestError('Incorrect start at');
  const msInDay = 24 * 60 * 60 * 1000;
  if (new Date().getTime() + 10 * msInDay < startAtDate.getTime()) {
    throw new CustomError.BadRequestError(
      'Start at must be no more than 10 days from today'
    );
  }
  task.startAt = startAt;
  const scheduleDate = `${startAtDate.getMinutes()} ${startAtDate.getHours()} ${startAtDate.getDate()} ${
    startAtDate.getMonth() + 1
  } *`;
  const schedule = cron.schedule(
    scheduleDate,
    async () => {
      task.status = TaskStatus.Assigned;
      task.finishedAt = null;
      task.startedAt = null;
      const robot = await Robot.findById(task.robot).select('_id serialNumber');
      task.events.push({
        timestamp: Date.now(),
        msg: `Assigned to robot ${robot.serialNumber}`,
      });
      if (robot)
        websocketNotifyRobot(robot, {
          robotId: robot._id,
          type: 'taskassigned',
          value: task.id,
        });
      task.save();
    },
    { scheduled: false }
  );

  schedule.start();
};

const createTask = async (req, res) => {
  //  console.log(req.body, req.params, req.query)
  // const companyId = req.body.companyId || req.params.companyId
  // const company = await Company.findOne({ _id: companyId });
  // if (!company) {
  //   throw new CustomError.BadRequestError(`Company with id ${companyId} not found`);
  // }
  // req.body.company = company._id;

  const { itemId, sourceId, destinationId, ttypeId, name, startAt, ...body } =
    req.body;

  const tasktype = await TaskType.findOne({ _id: ttypeId });
  if (!tasktype)
    throw new CustomError.BadRequestError(
      `Task Type with id ${ttypeId} not found`
    );
  body.type = tasktype._id;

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
  if (!item.company.equals(ws.environment.company)) {
    throw new CustomError.BadRequestError(
      `Source Workspace's company and Item's company don't match`
    );
  }
  body.environment = env._id;
  body.source = ws._id;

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
  let robot = null;
  if (rcount == 1) {
    robot = await Robot.findOne({ environment: env._id });
    body.robot = robot._id;
    body.status = TaskStatus.Assigned;
    body.finishedAt = null;
    body.startedAt = null;
    body.events.push({
      timestamp: Date.now(),
      msg: `Assigned to robot ${robot.serialNumber}`,
    });
  }
  body.createdBy = req.user._id;
  const task = new Task(body);
  task.__user = req.user.forAudit();
  if (startAt && task.status === TaskStatus.Pending) {
    scheduleTaskStartAt({ task, startAt });
  }
  await task.save();
  await task.populate(Task.populateArray());
  if (rcount == 1) {
    websocketNotifyRobot(robot, {
      robotId: robot._id,
      type: 'taskassigned',
      value: task.id,
    });
  }
  res.status(StatusCodes.CREATED).json(task);
};

const getById = async (req, res) => {
  //console.log(req.params)
  const id = req.params.taskId;
  const task = await Task.findOne({ _id: id })
    .select('-_v')
    .populate(Task.populateArray());
  if (!task) {
    throw new CustomError.BadRequestError(`Task with id ${id} not found`);
  }
  res.status(StatusCodes.OK).json(task);
};

const update = async (req, res) => {
  //  console.log(req.query, req.params, req.body)
  const taskId = req.params.taskId;
  const {
    ttypeId,
    itemId,
    sourceId,
    destinationId,
    name,
    comments,
    priority,
    status,
    robotId,
    startAt,
    source_area,
    destination_area,
  } = req.body;

  const task = await Task.findOne({ _id: taskId }).populate(
    Task.populateArray()
  );
  if (!task) {
    throw new CustomError.BadRequestError(`Task with id ${taskId} not found`);
  }

  if (startAt) task.startAt = startAt;

  if (status) {
    if (
      [TaskStatus.Failed, TaskStatus.Canceled].includes(task.status) &&
      [TaskStatus.Pending, TaskStatus.Assigned].includes(status)
    ) {
      //task restart
      task.status = status;
      task.finishedAt = null;
      task.startedAt = null;
      task.events.push({
        timestamp: Date.now(),
        msg: `Task restarted by ${req.user.username}`,
      });
    } else {
      // if (status !== TaskStatus.RequestCancel)
      //   throw new CustomError.BadRequestError(`Incorrect status. Only ${TaskStatus.RequestCancel} is allowed`);

      // Task event save user that did complete update
      if ([TaskStatus.Failed, TaskStatus.Canceled].includes(task.status))
        throw new CustomError.BadRequestError(`Can not cancel this task`);

      if (
        task.status === TaskStatus.InProgress &&
        status === TaskStatus.RequestCancel
      ) {
        task.status = TaskStatus.RequestCancel;
        task.events.push({
          timestamp: Date.now(),
          msg: `Cancel requested by ${req.user.username}`,
        });
        websocketNotifyRobot(task.robot, {
          robotId: task.robot._id,
          type: 'taskcanceled',
          value: task._id,
        });
      } else if (
        [TaskStatus.InProgress, TaskStatus.Assigned].includes(task.status) &&
        status === TaskStatus.Completed
      ) {
        task.status = status;
        task.events.push({
          timestamp: Date.now(),
          msg: `Task completed by ${req.user.username}`,
        });
      } else {
        task.status = TaskStatus.Canceled;
        task.finishedAt = Date.now();
        if (task.robot)
          await Robot.findByIdAndUpdate(task.robot._id, { currentTask: null });
        task.events.push({
          timestamp: Date.now(),
          msg: `Task canceled by ${req.user.username}`,
        });
      }
    }
  } else {
    if (![TaskStatus.Pending, TaskStatus.Assigned].includes(task.status)) {
      if (task.status === TaskStatus.InProgress)
        throw new CustomError.BadRequestError(`Can modify running task`);
      else throw new CustomError.BadRequestError(`Can modify finished task`);
    }

    if (robotId) {
      if (!task.robot || !task.robot.equals(robotId)) {
        const robot = await Robot.findOne({ _id: robotId });
        if (!robot)
          throw new CustomError.BadRequestError(
            `Robot with id ${robotId} not found`
          );
        if (!task.company.equals(robot.company))
          throw new CustomError.BadRequestError(
            `Task's and Robot's company does not match`
          );
        task.robot = robot._id;
        task.status = TaskStatus.Assigned;
        task.finishedAt = null;
        task.startedAt = null;
        task.events.push({
          timestamp: Date.now(),
          msg: `Assigned to ${robot.serialNumber} by ${req.user.username}`,
        });
        robotNotification({
          task,
          robot,
          eventType: EventTypes.taskAssignments,
        });
        websocketNotifyRobot(robot, {
          robotId: robot._id,
          type: 'taskassigned',
          value: task.id,
        });
      }
    } else {
      if (ttypeId) {
        const tasktype = await TaskType.findOne({ _id: ttypeId });
        if (!tasktype)
          throw new CustomError.BadRequestError(
            `Task Type with id ${ttypeId} not found`
          );
        task.type = tasktype._id;
      }
      if (itemId && !task.item.equals(itemId)) {
        const item = await Item.findOne({ _id: itemId });
        if (!item)
          throw new CustomError.BadRequestError(
            `Item with id ${itemId} not found`
          );
        if (!task.company.equals(item.company))
          throw new CustomError.BadRequestError(
            `Task's and Item's company does not match`
          );
        task.item = item._id;
      }
      let env = task.source?.environment || task.destination?.environment;
      if (sourceId && !task.source.equals(sourceId)) {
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
        if (!task.company.equals(ws.environment.company))
          throw new CustomError.BadRequestError(
            `Task's and Source Workspace's company does not match`
          );
        task.source = ws._id;
      }

      if (sourceId) task.source_area = source_area || undefined;

      if (destinationId && !task.destination.equals(destinationId)) {
        const ws = await Workspace.findOne({ _id: destinationId }).populate(
          'environment',
          'company'
        );
        if (!ws) {
          throw new CustomError.BadRequestError(
            `Workspace with id ${destinationId} not found`
          );
        }
        if (!task.company.equals(ws.environment.company))
          throw new CustomError.BadRequestError(
            `Task's and Destination Workspace's company does not match`
          );
        if (!ws.environment._id.equals(env._id))
          throw new CustomError.BadRequestError(
            `Source and Destination Workspace's environment does not match`
          );
        // if (task.source.equals(ws._id))
        //   throw new CustomError.BadRequestError(`Task's Source and Destination should be different`);
        env = ws.environment;
        task.destination = ws._id;
      }

      if (destinationId) task.destination_area = destination_area || undefined;

      task.environment = env._id;
      const rcount = await Robot.countDocuments({ environment: env._id });
      //console.log('Robots found: ', rcount, 'Env: ', env)
      if (rcount === 1) {
        const robot = await Robot.findOne({ environment: env._id });
        if (!task.robot || !task.robot.equals(robot._id)) {
          task.robot = robot._id;
          task.status = TaskStatus.Assigned;
          task.finishedAt = null;
          task.startedAt = null;
          task.events.push({
            timestamp: Date.now(),
            msg: `Assigned to robot ${robot.serialNumber}`,
          });
        }
      } else if (rcount === 0) {
        task.robot = null;
        task.status = TaskStatus.Pending;
      }

      if (comments) task.comments = comments;
      if (priority) task.priority = priority;
    }
  }
  if (startAt && task.status === TaskStatus.Pending) {
    scheduleTaskStartAt({ task, startAt });
  }
  task.__user = req.user.forAudit();
  const modifiedPaths = task.modifiedPaths();
  if (modifiedPaths.includes('status')) {
    robotNotification({
      task,
      robot: await Robot.findById(task.robot),
      eventType: getEventType(task.status),
    });
  }
  await task.save();
  await task.populate(Task.populateArray());
  res.status(StatusCodes.OK).json(task);
};

const getHistory = async (req, res) => {
  const taskId = req.params.taskId;

  const task = await Task.findOne({ _id: taskId });
  if (!task) {
    throw new CustomError.BadRequestError(`Task with id ${taskId} not found`);
  }
  const { history, total } = await getHistories({
    model: task,
    params: req.query,
  });

  //console.log(history, total)
  res.status(StatusCodes.OK).json({ history, total });
};

const getTasksDashPoints = async (req, res) => {
  const { companyId, robotId } = req.params;
  const { status, period = '7-days' } = req.query;
  const { data: emptyData, periodQuery } = createPeriodData({ period });
  const query = { ...periodQuery };
  if (companyId) query.company = companyId;
  if (robotId) query.robot = robotId;
  if (status && status !== 'all') query.status = status;

  let sort = { createdAt: -1 };
  const tasks = await Task.find(query).select('_id createdAt').sort(sort);
  const data = fillPeriodData({ emptyData, period, elements: tasks });

  res.status(StatusCodes.OK).json(data);
};

const getTasksWeeklyStats = async (req, res) => {
  //console.log(req.params, req.query, req.body)
  const { companyId, robotId } = req.params;
  const { period = '7-days' } = req.query;
  const query = {};
  if (companyId) query.company = companyId;
  if (robotId) query.robot = robotId;
  let data = [];
  const dp = period.split('-', 2);
  //console.log( dp)
  let d = dayjs().startOf('day');

  const daysBack = parseInt(dp[0]);
  d = dayjs()
    .startOf('day')
    .subtract(daysBack - 1, 'day');
  query.createdAt = { $gte: d.$d };
  for (let i = 0; i < daysBack; i++) {
    const cd = d.add(i, 'day');
    let hours = [];
    for (let j = 0; j < 24; j++) {
      hours.push({ x: j, y: 0 });
    }
    let day = { name: cd.format('ddd, MMM D'), data: hours, date: cd.$d };
    data.push(day);
  }
  let sort = { createdAt: -1 };
  const qs = Task.find(query).select('_id createdAt').sort(sort);
  const tasks = await qs.exec();
  tasks.forEach((t) => {
    let cd = dayjs(t.createdAt);
    const i = data.findIndex((day) => {
      return dayjs(day.date).isSame(cd.startOf('day'));
    });
    if (i > -1) {
      const j = data[i].data.findIndex((hd) => {
        return hd.x === cd.hour();
      });
      if (j > -1) {
        data[i].data[j].y += 1;
      }
    }
  });
  res.status(StatusCodes.OK).json(data);
};

module.exports = {
  getAllTasks,
  createTask,
  getById,
  update,
  getHistory,
  getTasksDashPoints,
  getTasksWeeklyStats,
};
