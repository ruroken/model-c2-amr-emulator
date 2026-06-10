// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const {
  safeParse,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
  toObjectId,
} = require('../utils');

const { getGridFSFiles } = require('../db/gridfs-service');
const {
  createRobotMap,
  getRobotMaps,
  getRobotMap,
  updateMapWaypoints,
  updateMapZones,
} = require('./robotMaps');

const Robot = require('../models/Robot');
const RobotReassignment = require('../models/RobotReassignment');
const RobotMap = require('../models/RobotMap');
const Environment = require('../models/Environment');
const Company = require('../models/Company');
const Task = require('../models/Task');
const RobotModel = require('../models/RobotModel');
const HighLevelAudit = require('../models/HighLevelAudit');
const ChargingEvent = require('../models/ChargingEvents');
const SoftwareUpdate = require('../models/SoftwareUpdates');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const { TaskStatus } = require('../utils/tasks');
const { RobotType } = require('../utils/robotType');
const mongoose = require('mongoose');
const getHistories = require('../db/audit-trail').getHistories;
const {
  websocketNotifyRobot,
  websocketIsRobotConnected,
} = require('../websockets');
const {
  createPeriodData,
  fillPeriodData,
  combineObjectsInRanges,
  removeTime,
} = require('../utils');
const dayjs = require('dayjs');
const {
  createGridFSWriteStream,
  uploadToGridFS,
  createGridFSReadStream,
  deleteGridFSFile,
} = require('../db/gridfs-service');
const ObjectId = require('mongoose').Types.ObjectId;
// const pLimit = require('p-limit');
// const limit = pLimit(5);

const Versions = require('compare-versions');

const OpenAI = require('openai');
const path = require('path');
const fs = require('fs');
const logger = require('../logger');
const SoftwareUpdates = require('../models/SoftwareUpdates');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const default_select = '-__v -authToken';
const select_for_list =
  '-__v -authToken -keepOut -events -waypoints -routes -comments -createdAt -updatedAt -mapDescr -mapImage -mapUUID -lockPin -softwareUpdate';
const select_for_info =
  '-__v -authToken -keepOut -events -mapDescr -mapImage -mapUUID -lockPin';
const SECONDS_IN_DAY = 86400;

const findRobot = async (robotId) => {
  const robot = await Robot.findOne({ _id: robotId }); //.populate(Robot.populateArray())
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }
  return robot;
};

const findRobotWithPopulation = async (robotId) => {
  const robot = await Robot.findOne({ _id: robotId }).populate(
    Robot.populateArray()
  );
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }
  return robot;
};

// const findRobotSN = async (robotSN) => {
//   var robot = await Robot.findOne({'serialNumber': robotSN }); //.populate(Robot.populateArray())
//   if (!robot) {
//     if (ObjectId.isValid(robotSN) && String(new ObjectId(robotSN)) === robotSN)
//         robot = await Robot.findOne({ _id: robotSN });
//   }
//   if (!robot) {
//     throw new CustomError.BadRequestError(`Robot with SN or id ${robotSN} not found`);
//   }
//   return robot;
// };

const getAllRobots = async (req, res) => {
  const { companyId, envId } = req.params;

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const needsCompany = Object.keys(sortObj).some((k) =>
    k.startsWith('company.')
  );
  const needsEnv = Object.keys(sortObj).some((k) =>
    k.startsWith('environment.')
  );
  const hasRefSort = needsCompany || needsEnv;

  const page = Number(req.query.page || 1);
  const limit = Number(req.query.perPage || 20);
  const isPaged = Boolean(req.query.page && req.query.perPage);
  const isSelect = req.query.for === 'select';

  const query = {};

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (companyId) query.company = toObjectId(companyId);
  if (filter.companyId) query.company = toObjectId(filter.companyId);
  if (envId) query.environment = toObjectId(envId);
  if (filter.envId) query.environment = toObjectId(filter.envId);

  if (filter.serialNumber) {
    const serialNumberQuery = createSafeRegexQuery(
      'serialNumber',
      filter.serialNumber,
      100
    );
    if (serialNumberQuery) query.serialNumber = serialNumberQuery;
  }
  if (filter.modelName) {
    const modelNameQuery = createSafeRegexQuery(
      'modelName',
      filter.modelName,
      100
    );
    if (modelNameQuery) query.modelName = modelNameQuery;
  }
  if (filter.modelType) query.modelType = filter.modelType;

  //sort by date of assembly
  if (filter.assemblyDateFrom || filter.assemblyDateTo) {
    query.assemblyDate = {};
    if (filter.assemblyDateFrom) {
      query.assemblyDate.$gte = new Date(filter.assemblyDateFrom);
    }
    if (filter.assemblyDateTo) {
      query.assemblyDate.$lte = new Date(filter.assemblyDateTo);
    }
  }

  let robots, total;

  if (!hasRefSort) {
    const qs = Robot.find(query);

    if (isSelect) qs.select('_id serialNumber');
    else qs.select(select_for_list).populate(Robot.populateArrayForList());

    if (isPaged) qs.skip(limit * (page - 1)).limit(limit);

    qs.sort(sortObj);

    [robots, total] = await Promise.all([
      qs.exec(),
      Robot.countDocuments(query),
    ]);
  } else {
    const pipeline = [{ $match: query }];

    if (needsCompany) {
      pipeline.push(
        {
          $lookup: {
            from: 'companies',
            let: { id: '$company' },
            pipeline: [
              { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
              { $project: { _id: 1, name: 1, isAdvancedNavigation: 1 } },
            ],
            as: 'company',
          },
        },
        { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } }
      );
    }

    if (needsEnv) {
      pipeline.push(
        {
          $lookup: {
            from: 'environments',
            let: { id: '$environment' },
            pipeline: [
              { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
              { $project: { _id: 1, name: 1, mapDescr: 1 } },
            ],
            as: 'environment',
          },
        },
        { $unwind: { path: '$environment', preserveNullAndEmptyArrays: true } }
      );
    }

    pipeline.push({ $sort: { ...sortObj, _id: 1 } });

    if (isPaged) {
      pipeline.push({ $skip: limit * (page - 1) }, { $limit: limit });
    }

    if (isSelect) {
      pipeline.push({ $project: { _id: 1, serialNumber: 1 } });
    } else {
      const excludeFields = {};
      select_for_list.split(' ').forEach((f) => {
        if (f.startsWith('-')) excludeFields[f.slice(1)] = 0;
      });

      pipeline.push({ $project: { ...excludeFields } });
    }

    robots = await Robot.aggregate(pipeline).collation({
      locale: 'en',
      strength: 1,
    });

    console.log(robots);
    total = await Robot.countDocuments(query);

    // if (!isSelect) {
    //   const alreadyLookedUp = [];
    //   if (needsCompany) alreadyLookedUp.push('company');
    //   if (needsEnv) alreadyLookedUp.push('environment');
    //
    //   const restPopulate = Robot.populateArray().filter(
    //     (p) => !alreadyLookedUp.includes(p.path)
    //   );
    //   console.log(restPopulate);
    //   if (restPopulate.length) {
    //     await Robot.populate(robots, restPopulate);
    //   }
    // }
  }

  robots.forEach(async (r) => {
    r.online = await websocketIsRobotConnected(r);
  });

  res.status(StatusCodes.OK).json({ robots, total });
};

const createRobot = async (req, res) => {
  const envId = req.body.envId; // || req.params.id
  if (envId && envId !== 'CLEAR') {
    const env = await Environment.findOne({ _id: envId });

    if (!env) {
      throw new CustomError.BadRequestError(
        `Environment with id ${envId} not found`
      );
    }

    req.body.environment = env._id;
    req.body.company = env.company;
  }

  const robotModel = await RobotModel.findOne({ _id: req.body.model });

  req.body.modelName = robotModel.name;
  req.body.modelType = robotModel.type;

  const robot = new Robot(req.body);

  robot.__user = req.user.forAudit();

  await robot.save();
  await robot.populate(Robot.populateArray());

  res.status(StatusCodes.CREATED).json(robot.toDTO());
};

const getById = async (req, res) => {
  const robotId = req.params.robotId;
  const robot = await Robot.findOne({ _id: robotId })
    .select(default_select)
    .populate(Robot.populateArray());
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }

  const robotMapData = await getRobotMap({ robotMapId: robot.activeRobotMap });
  const robj = robot.toObject();
  robj.waypoints = robotMapData?.waypoints;
  robj.online = await websocketIsRobotConnected(robot);
  res.status(StatusCodes.OK).json(robj);
};
const getRobotInfo = async (req, res) => {
  const robotId = req.params.robotId;
  const robot = await Robot.findOne({ _id: robotId })
    .select(select_for_info)
    .populate(Robot.populateArrayForList());
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }
  const robotMapData = await getRobotMap({ robotMapId: robot.activeRobotMap });
  var robj = robot.toObject();
  robj.waypoints = robotMapData?.waypoints.map((w) => {
    return { name: w.text, index: w.index };
  });
  robj.routes = robj.routes.map((r) => {
    return {
      name: r.name,
      isLoop: r.isLoop,
      _id: r._id,
      waypoints: r.waypoints.map((w) => {
        return w.waypointName;
      }),
    };
  });
  robj.online = await websocketIsRobotConnected(robot);
  res.status(StatusCodes.OK).json(robj);
};

const navigateRobot = async (req, res) => {
  const robotId = req.params.robotId;
  const wp = req.params.waypoint;
  const robot = await Robot.findOne({ _id: robotId });
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }
  const robotMapData = await getRobotMap({ robotMapId: robot.activeRobotMap });
  if (!robotMapData) {
    throw new CustomError.BadRequestError(
      `Can not mapdata for Robot with id ${robotId}`
    );
  }
  //console.log("req: ", wp, robotMapData)
  const waypoint = robotMapData.waypoints.find((w) => {
    return w.text == wp || w.index == wp;
  });
  //console.log(waypoint)
  if (!waypoint) {
    throw new CustomError.BadRequestError(`Waypoint '${wp}' not found`);
  }
  if (!(await websocketIsRobotConnected(robot))) {
    throw new CustomError.BadRequestError(
      `Robot with id ${robotId} is not connected now`
    );
  }
  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'navigateToWaypoint',
    value: parseInt(waypoint.index),
  });
  res.status(StatusCodes.OK).end();
};

const cancelRobotNavigation = async (req, res) => {
  const robotId = req.params.robotId;
  const robot = await Robot.findOne({ _id: robotId });
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }
  if (!(await websocketIsRobotConnected(robot))) {
    throw new CustomError.BadRequestError(
      `Robot with id ${robotId} is not connected now`
    );
  }
  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'cancelRoute',
    value: '',
  });
  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'cancelNavigation',
    value: '',
  });
  res.status(StatusCodes.OK).end();
};

const startRobotRoute = async (req, res) => {
  const robotId = req.params.robotId;
  const routeName = req.params.routeName;

  const robot = await Robot.findOne({ _id: robotId });
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }
  const route = robot.routes.find((r) => {
    return r.name == routeName;
  });
  if (!route) {
    throw new CustomError.BadRequestError(
      `Route with name ${routeName} is not found for robot ${robot._id}`
    );
  }
  if (!(await websocketIsRobotConnected(robot))) {
    throw new CustomError.BadRequestError(
      `Robot with id ${robotId} is not connected now`
    );
  }
  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'startRoute',
    value: route._id,
  });
  res.status(StatusCodes.OK).end();
};

// const cancelRobotRoute = async (req, res) => {
//   const robotId = req.params.robotId;
//   const robot = await Robot.findOne({ _id: robotId })
//   if (!robot) {
//     throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
//   }
//   if (!websocketIsRobotConnected(robot)) {
//     throw new CustomError.BadRequestError(`Robot with id ${robotId} is not connected now`);
//   }
//   websocketNotifyRobot(robot, {
//     robotId: robot._id,
//     type: "cancelRoute",
//     value: ''
//   })
//   res.status(StatusCodes.OK).end()
// }
const updatePortal = async (req, res) => {
  const robotId = req.params.robotId;

  const { name } = req.body;

  const robot = await findRobot(robotId);

  if (name) robot.name = name;

  await robot.save();
  await robot.populate(Robot.populateArray());

  res.status(StatusCodes.OK).json(robot.toDTO());
};

const update = async (req, res) => {
  const robotId = req.params.robotId;
  const {
    envId,
    name,
    model,
    serialNumber,
    assemblyDate,
    comments,
    mode,
    type,
    version,
    description,
    modelStartDate,
    modelEndDate,
    preferredChargingStation,
    softwareUpdate,
    apiLevel,
  } = req.body;

  //console.log(req.body)
  const robot = await findRobot(robotId);
  const previousCompanyId = robot.company?.toString() || null;

  if (envId === 'CLEAR') {
    await robot.unassignedAllTasks();
    robot.environment = null;
    robot.company = null;
  } else {
    if (
      envId &&
      (!robot.environment || envId != robot.environment.toString())
    ) {
      const env = await Environment.findOne({ _id: envId });
      if (!env)
        throw new CustomError.BadRequestError(
          `Environment with id ${envId} not found`
        );
      await robot.unassignedAllTasks();
      robot.environment = env._id;
      robot.company = env.company;
    }
  }
  if (model) {
    robot.model = model;

    const robotModel = await RobotModel.findById(model);

    robot.modelName = robotModel.name;
    robot.modelType = robotModel.type;
  }
  if (serialNumber) robot.serialNumber = serialNumber;
  if (assemblyDate) robot.assemblyDate = assemblyDate;
  if (mode) robot.mode = mode;
  if (type) robot.type = type;
  if (version) robot.version = version;
  if (description) robot.description = description;
  if (modelStartDate) robot.modelStartDate = modelStartDate;
  if (modelEndDate) robot.modelEndDate = modelEndDate;
  if (typeof comments === 'string') robot.comments = comments;
  if (apiLevel) robot.apiLevel = apiLevel;

  robot.preferredChargingStation = preferredChargingStation;
  robot.softwareUpdate = softwareUpdate;

  if (name) robot.name = name;

  robot.__user = req.user.forAudit();
  await robot.save();

  const currentCompanyId = robot.company?.toString() || null;
  if (previousCompanyId !== currentCompanyId) {
    await RobotReassignment.create({
      robot: robot._id,
      fromCompany: previousCompanyId,
      toCompany: currentCompanyId,
      username: req.user.username,
      date: new Date(),
    });
  }

  await robot.populate(Robot.populateArray());
  res.status(StatusCodes.OK).json(robot.toDTO());

  if (robot.mode) {
    websocketNotifyRobot(robot, {
      robotId: robot._id.toString(),
      type: 'robot_mode',
      value: robot.mode,
    });
  }
  websocketNotifyRobot(robot, {
    robotId: robot._id.toString(),
    type: 'setEnv',
    value: {
      environment: robot.environment?._id.toString(),
      environment_name: robot.environment?.name,
      company_name: robot.company?.name,
      robot_name: robot.name,
      robot_sn: robot.serialNumber,
      api_level: robot.apiLevel,
      routes_updated_at: robot.routesUpdatedAt.toISOString(),
    },
  });
};

const getHistory = async (req, res) => {
  const robotId = req.params.robotId;

  const robot = await findRobot(robotId);
  const { history, total } = await getHistories({
    model: robot,
    params: req.query,
  });
  //console.log(history, total)
  res.status(StatusCodes.OK).json({ history, total });
};

const updateStatus = async (req, res) => {
  // const robotId = req.params.id;

  // const robot = await Robot.findOne({ _id: robotId });
  // if (!robot) {
  //   throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  // }

  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }
  const robot = req.robot;
  await robot.updateStatus(req.body);
  // const { task, justRebooted, ...rest } = req.body;
  // robot.status = {...robot.status, ...rest};
  // robot.lastSeen = Date.now();
  // if (justRebooted && robot.currentTask) {
  //   const ctask = await Task.findOne({_id: robot.currentTask})
  //   if (ctask) {
  //     robot.currentTask = null
  //     ctask.finishedAt = Date.now()
  //     ctask.status = TaskStatus.Failed
  //     ctask.events.push({timestamp: ctask.finishedAt, msg: 'Task failed because of robot reboot'})
  //     await ctask.save();
  //   }
  // } else {
  //   if (task) {
  //     const ctask = await Task.findOne({_id: robot.currentTask})
  //     if (!ctask)
  //       throw new CustomError.NotFoundError(`Robot does not have an active task`);
  //     if (![TaskStatus.Canceled, TaskStatus.Completed, TaskStatus.Failed, TaskStatus.InProgress].includes(task.status))
  //       throw new CustomError.BadRequestError(`Incorrect status`);
  //     if (task.status !== TaskStatus.InProgress) {
  //       robot.currentTask = null
  //       ctask.finishedAt = Date.now()
  //     }
  //     //console.log(task)
  //     ctask.status = task.status;
  //     ctask.startedAt = Date.now();

  //     if (task.msg && task.timestamp) {
  //       ctask.events.push({timestamp: task.timestamp, msg: task.msg})
  //     }
  //     await ctask.save()
  //   }
  // }
  // await robot.save();
  await robot.populate('currentTask', '_id status');
  const tc = await Task.countDocuments({
    robot: robot._id,
    status: TaskStatus.Assigned,
  });
  const jr = robot.toDTO();
  jr.taskAvailable = tc > 0;
  res.status(StatusCodes.OK).json(jr);
};

const getAuthToken = async (req, res) => {
  const robotId = req.params.id;
  const robot = await findRobot(robotId);

  robot.__user = req.user.forAudit();
  const token = await robot.genAuthToken();
  res.status(StatusCodes.OK).json({ token });
};

const checkAuthToken = async (req, res) => {
  const robotId = req.params.id;
  const robotToken = await Robot.findOne({ _id: robotId }).select('authToken');

  res.status(StatusCodes.OK).json(robotToken?.authToken);
};

const uploadEnvMapFile = async (req, res) => {
  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }
  const robot = req.robot;

  const robotMapData = await createRobotMap({
    robotId: robot._id,
    requestData: req,
    robotStatus: robot.status,
    activeRobotMap: robot.activeRobotMap,
  });
  robot.activeRobotMap = robotMapData._id;

  sendZoneToRobot(robot, robotMapData);

  res.status(StatusCodes.OK).json({ robot });

  // if (robot.modelType == RobotType.CART) {
  //   const routes_changed = await robot.uploadMap(req);
  //   if (routes_changed) {
  //     websocketNotifyRobot(robot, {
  //       robotId: robot._id,
  //       type: 'setKeepoutZones',
  //       value: robot.keepOut,
  //     });
  //     websocketNotifyRobot(robot, {
  //       robotId: robot._id,
  //       type: 'downloadRoutes',
  //       value: '',
  //     });
  //   }
  //
  //   res.status(StatusCodes.OK).json({ robot: robot });
  // } else {
  //   const env = await Environment.findOne({ _id: robot.environment });
  //   if (!env) {
  //     throw new CustomError.BadRequestError(
  //       `Environment for robot ${robot.serialNumber} is not set`
  //     );
  //   }
  //
  //   await env.uploadMap(req);
  //   res.status(StatusCodes.OK).json({ environment: env });
  // }
};

const downloadMapFiles = async (req, res) => {
  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }
  const robot = req.robot;

  const robotMaps = await getRobotMaps(robot._id);

  await robot.downloadMaps(res, robotMaps);
};

const downloadMapFile = async (req, res) => {
  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }

  const robot = req.robot;

  const robotMap = await getRobotMap({
    robotMapId: req.params.id,
  });

  await robot.downloadMap(res, robotMap);
};

const getAllRobotMaps = async (req, res) => {
  const { robotId } = req.params;

  const robotMaps = await getRobotMaps(robotId);

  res.status(StatusCodes.OK).json(robotMaps);
};

const getMapWithObjects = async (req, res) => {
  const { robotId, mapId } = req.params;

  let result = { pins: [] };

  const paths = Robot.populateArray().filter((p) => p.path !== 'routes');

  const [robotMap, robotData] = await Promise.all([
    getRobotMap({
      robotMapId: mapId,
    }),
    Robot.findOne({ _id: robotId })
      .select('_id serialNumber name status environment')
      .populate(paths)
      .lean(),
  ]);

  const mapData = await getGridFSFiles(robotMap?.mapImage);
  const mapImage = await createGridFSReadStream(robotMap?.mapImage);

  if (mapData && mapImage) {
    var mapbufs = [];

    mapImage.on('data', (data) => {
      mapbufs.push(Buffer.from(data));
    });

    mapImage.on('close', async () => {
      result = {
        ...result,
        image: {
          data: Buffer.concat(mapbufs).toString('base64'),
          type: mapData.metadata?.contentType || mapData.contentType,
        },
        currentObject: { ...robotMap, ...robotData },
      };

      res.status(StatusCodes.OK).json(result);
    });

    mapImage.on('error', () => {
      res.status(StatusCodes.NOT_FOUND).json({ msg: 'Robot map not found' });
    });
  } else {
    res.status(StatusCodes.NOT_FOUND).json({ msg: 'Robot map not found' });
  }
};

const updateWaypoints = async (req, res) => {
  // const { uuid, waypoints } = req.body;
  const waypoints = req.body;
  const robot = req.robot;

  if (!robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }

  await updateMapWaypoints({
    waypoints,
    activeRobotMap: robot.activeRobotMap,
  });

  res.status(StatusCodes.OK).json(robot.toDTO());
};

const envInfo = async (req, res) => {
  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }
  const robot = req.robot;

  const env = await Environment.findOne({ _id: robot.environment });
  if (!env) {
    throw new CustomError.BadRequestError(
      `Environment for robot ${robot.serialNumber} is not set`
    );
  }
  const company = await Company.findOne({ _id: env.company });
  if (!company) {
    throw new CustomError.BadRequestError(
      `Company with id ${env.company} not found`
    );
  }
  const info = {
    companyId: company._id,
    companyName: company.name,
    detectionModelVersion: company.detectionModelVersion || 0,
    envId: env._id,
    envName: env.name,
    mapVersion: env.mapVersion || 0,
  };

  res.status(StatusCodes.OK).json(info);
};

const downloadDetectionModel = async (req, res) => {
  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }
  const robot = req.robot;

  const company = await Company.findOne({ _id: robot.company });
  if (!company) {
    throw new CustomError.BadRequestError(
      `Company with id ${robot.company} not found`
    );
  }
  company.downloadDetectionModel(res);
};

const takeNextTask = async (req, res) => {
  const robot = req.robot;
  if (!robot) throw new CustomError.BadRequestError(`Robot is not set`);

  const query = {
    robot: robot._id,
    status: TaskStatus.Assigned,
  };
  const task = await Task.findOne(query).sort({ priority: -1, createdAt: 1 });
  if (!task) throw new CustomError.NotFoundError(`No tasks found`);

  let ctask;
  try {
    ctask = {
      taskId: task._id,
      taskName: task.name,
      taskScript: await task.prepareBTree(),
    };
  } catch (e) {
    task.events.push({
      timestamp: Date.now(),
      msg: 'Failed to generate action script. Check workspaces setup.',
    });
    task.status = TaskStatus.Failed;
    task.save();
    throw e;
  }
  //  const session = await mongoose.startSession();
  //  await session.withTransaction(async () => {
  task.events.push({
    timestamp: Date.now(),
    msg: `Task picked up by robot ${robot.serialNumber}`,
  });
  await task.save();
  // })
  //  session.endSession();
  res.status(StatusCodes.OK).json(ctask);
};

const uploadCameraSnapshot = async (req, res) => {
  const robot = req.robot;
  if (!robot) throw new CustomError.BadRequestError(`Robot is not set`);

  if (!['image/png', 'image/jpeg'].includes(req.headers['content-type']))
    throw new CustomError.BadRequestError(`Unexpeced content-type`);

  const stream = await createGridFSWriteStream(req, {
    ref: { model: 'Snapshot', path: 'file' },
  });
  res.status(StatusCodes.OK).json({ imageFile: stream.id.toString() });
};

const uploadImage = async (req, res) => {
  //  console.log(req.params, req.query)
  const { robotId } = req.params;
  const robot = await findRobot(robotId);

  robot.__user = req.user.forAudit();
  await robot.uploadImage(req);
  res.status(StatusCodes.OK).json(robot);
};

const downloadImage = async (req, res) => {
  const { robotId } = req.params;
  const robot = await findRobot(robotId);
  robot.downloadImage(res);
};

// const uploadMap = async (req, res) => {
//   const { robotId } = req.params;
//   const robot = await findRobot(robotId);

//   robot.__user = req.user.forAudit();
//   await robot.uploadMap(req);
//   res.status(StatusCodes.OK).json(robot);
// };

// const downloadMap = async (req, res) => {
//   const { robotId } = req.params;
//   const robot = await findRobot(robotId);
//   robot.downloadMap(res);
// };

const getTasksPoints = async (req, res) => {
  const { robotId, status, daysBack = 365 } = req.params;
  const robot = await findRobot(robotId);
  if (!robot) throw new CustomError.NotFoundError(`No tasks found`);

  const date = removeTime();
  date.setDate(date.getDate() - daysBack);

  const tasks = await Task.find({
    robot: robot._id,
    createdAt: { $gte: date },
    ...(status ? { status } : {}),
  });
  const all = [];
  const failed = [];
  const completed = [];

  tasks.forEach((el) => {
    const allTaskCurrent = all.find(
      ([timestamp]) =>
        removeTime(timestamp).getTime() === removeTime(el.createdAt).getTime()
    );
    const failedCurrent = failed.find(
      ([timestamp]) =>
        removeTime(timestamp).getTime() ===
          removeTime(el.createdAt).getTime() && el.status === TaskStatus.Failed
    );
    const completeCurrent = completed.find(
      ([timestamp]) =>
        removeTime(timestamp).getTime() ===
          removeTime(el.createdAt).getTime() &&
        el.status === TaskStatus.Completed
    );

    if (allTaskCurrent) allTaskCurrent[1]++;
    else all.push([el.createdAt, 1]);

    if (failedCurrent) failedCurrent[1]++;
    else if (el.status === TaskStatus.Failed)
      failed.push([removeTime(el.createdAt), 1]);

    if (completeCurrent) completeCurrent[1]++;
    else if (el.status === TaskStatus.Completed)
      completed.push([removeTime(el.createdAt), 1]);
  });
  const sortCallback = (a, b) => (a[0] > b[0] ? 1 : -1);

  all.sort(sortCallback);
  failed.sort(sortCallback);
  completed.sort(sortCallback);

  res.status(StatusCodes.OK).json({ all, failed, completed });
};

const getTimeAllocation = async (req, res) => {
  const { robotId, companyId } = req.params;
  const { period = '7-days' } = req.query;

  let { data: emptyData, periodQuery } = createPeriodData({ period });
  if (robotId) periodQuery.robot = robotId;
  if (companyId) periodQuery.company = companyId;
  let workingTime, chargingTime, offlineTime;

  const chargingEvents = await ChargingEvent.find(periodQuery);
  if (companyId) {
    const highLevelAudits = await HighLevelAudit.find(periodQuery).populate({
      path: 'robot',
      select: '_id serialNumber company',
      match: { company: companyId },
    });

    const combinedWork = combineObjectsInRanges({
      elements: highLevelAudits,
      mapCallback: (el) => ({
        from: el.createdAt,
        to: dayjs(el.createdAt).add(el.time, 'second').$d,
      }),
    });
    workingTime = fillPeriodData({
      emptyData,
      elements: combinedWork,
      period,
      field: 'from',
      incrementField: (range) => dayjs(range.to).diff(range.from) / 1000,
    });

    const combinedCharging = combineObjectsInRanges({
      elements: chargingEvents,
      mapCallback: (el) => ({ from: el.inTimestamp, to: el.outTimestamp }),
    });

    chargingTime = fillPeriodData({
      emptyData,
      elements: combinedCharging,
      incrementField: (range) => dayjs(range.to).diff(range.from) / 1000,
    });
  } else if (robotId) {
    const highLevelAudits = await HighLevelAudit.find({
      ...periodQuery,
      robot: robotId,
    });
    workingTime = fillPeriodData({
      emptyData,
      period,
      elements: highLevelAudits,
      incrementField: 'time',
    });
    chargingTime = fillPeriodData({
      emptyData,
      elements: chargingEvents,
      incrementField: (el) =>
        (el.outTimestamp?.getTime() - el.inTimestamp.getTime()) / 1000,
      period,
    });
  }
  offlineTime = chargingTime.map(([time, val]) => {
    const workingDuration = workingTime.find((el) => el[0] === time);
    const duration =
      SECONDS_IN_DAY - val - (workingDuration ? workingDuration[1] : 0);
    return [time, duration > 0 ? duration : 0];
  });

  res.status(StatusCodes.OK).json([
    { name: 'Offline', data: offlineTime },
    { name: 'Charging', data: chargingTime },
    { name: 'Working', data: workingTime },
  ]);
};

const getRobotMapZones = async (req, res) => {
  const { mapId } = req.params;

  const robotMapData = await getRobotMap({ robotMapId: mapId });

  res.status(StatusCodes.OK).json(robotMapData.zones);
};

const sendZoneToRobot = (robot, robotMapData) => {
  //console.log(robot.activeRobotMap, robotMapData._id )
  if (robot.activeRobotMap?.toString() != robotMapData._id.toString()) {
    // send only for active map
    //console.log('not active map')
    return;
  }

  let zones = robotMapData?.zones || [];
  if (
    Versions.compareVersions(
      robot.status?.software_version || '1.0.0',
      '3.0.0'
    ) == -1
  ) {
    //console.log('Filtering of keep out zones is neede');
    zones = (robotMapData?.zones || []).filter(function (x) {
      return x.type == 'keepOut' || x.type == 'keepOutV2';
    });
    //console.log(robotMapData.mapUUID, zones)
    zones = zones.map(function (kz) {
      return kz.coords.map(function (k) {
        // we need to make sure we send coordinates as doubles overwise
        // boost parser on cloud_connect node throws exectption.
        return {
          x: Number.isInteger(k.x) ? k.x + 0.00000001 : k.x,
          y: Number.isInteger(k.y) ? k.y + 0.00000001 : k.y,
          _id: k._id,
        };
      });
    });
    //console.log(keepOut)
  }

  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'setKeepoutZones',
    value: zones,
  });
};

const updateRobotMapZones = async (req, res) => {
  const data = req.body;
  const { mapId, robotId } = req.params;

  const robotMapData = await updateMapZones({ mapId, zones: data });
  const robot = await findRobot(robotId);

  // robotMapData.zones = data;
  //
  // await robotMapData.save();

  sendZoneToRobot(robot, robotMapData);

  res.status(StatusCodes.OK).json(robotMapData.zones);
};

const waypoints = async (req, res) => {
  const { robotId } = req.params;
  const robot = await findRobot(robotId);
  res.status(StatusCodes.OK).json(robot.waypoints);
};

const getRoutes = async (req, res) => {
  const { robotId } = req.params;

  const robot = await findRobotWithPopulation(robotId);

  res.status(StatusCodes.OK).json(robot.routes);
};

const deleteWavFile = async (id) => {
  if (id) {
    try {
      await deleteGridFSFile(id);
    } catch (e) {
      logger.warn({
        message: `Error deliting wav file: ${e}`,
        color: 'yellow',
      });
    }
  }
};
const generateVoiceAndSaveByGridFS = async ({ voice, input, metadata }) => {
  const announcement = await openai.audio.speech.create({
    model: 'tts-1',
    response_format: 'wav',
    speed: 0.9,
    voice,
    input,
  });

  const bufferAnnouncementText = Buffer.from(await announcement.arrayBuffer());

  return uploadToGridFS(bufferAnnouncementText, metadata);
};

const updateRoutes = async (req, res) => {
  const robotId = req.params.robotId;
  const data = req.body.routes;

  const robot = await findRobot(robotId);

  // var bad_route_wp = new Set()
  // data?.forEach(function(route) {
  //   route.waypoints?.forEach(function(waypoint) {
  //     if (!robot.waypoints?.some((way) => waypoint.waypointName === way.text) )  {
  //       bad_route_wp.add({route: route.name, waypoint: waypoint.waypointName })
  //     }
  //   })
  // })
  // if (bad_route_wp.size > 0) {
  //   var errmsg = "Waypoints "
  //   bad_route_wp.forEach(function(v) {
  //     errmsg += `'${v.waypoint}' (${v.route}), `
  //     //console.log(v)
  //   })
  //   throw new CustomError.BadRequestError(`${errmsg} not found`);
  // }

  const openAIRequests = [];

  for (let [routeIndex, route] of data.entries()) {
    for (let [waypointIndex, waypoint] of route.waypoints.entries()) {
      if (!waypoint.announcementFile1 && waypoint.announcementText1) {
        openAIRequests.push({
          generateData: {
            voice: waypoint.voice,
            input: waypoint.announcementText1,
            metadata: {
              contentType: 'audio/wav',
              ref: {
                model: 'Robot',
                path: `routes[${routeIndex}].waypoints[${waypointIndex}].announcementFile1`,
              },
            },
          },
          routeIndex,
          waypointIndex,
          file: 'announcementFile1',
        });
      }

      if (!waypoint.announcementFile2 && waypoint.announcementText2) {
        openAIRequests.push({
          generateData: {
            voice: waypoint.voice,
            input: waypoint.announcementText2,
            metadata: {
              contentType: 'audio/wav',
              ref: {
                model: 'Robot',
                path: `routes[${routeIndex}].waypoints[${waypointIndex}].announcementFile2`,
              },
            },
          },
          routeIndex,
          waypointIndex,
          file: 'announcementFile2',
        });
      }

      const { default: PQueue } = await import('p-queue');

      const queue = new PQueue({ intervalCap: 50, interval: 60000 });

      const results = await Promise.all(
        openAIRequests.map((request) =>
          queue.add(() => generateVoiceAndSaveByGridFS(request.generateData))
        )
      );

      results?.forEach((result, index) => {
        const openAIFileData = openAIRequests[index];
        const routeIndex = openAIFileData.routeIndex;
        const waypointIndex = openAIFileData.waypointIndex;

        data[routeIndex].waypoints[waypointIndex][openAIFileData.file] =
          result.id;
      });
    }

    // route.ready = true;
  }

  robot.routes = data;
  robot.routesUpdatedAt = Date.now();

  robot.__user = req.user.forAudit();
  await robot.save();

  const robotRoutes = await Robot.findOne({ _id: robotId })
    .select('routes')
    .populate(Robot.populateArray());

  // const routes_ready = !robot.routes.some((route) => route.ready !== true)
  // if (routes_ready) {
  //console.log('websocketNotifyRobot downloadRoutes')
  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'downloadRoutes',
    value: '',
  });
  // }
  res.status(StatusCodes.OK).json(robotRoutes);
};

const deleteRoute = async (req, res) => {
  const robotId = req.params.robotId;
  const routeId = req.params.routeId;

  const robot = await findRobot(robotId);
  const routes = robot.routes;

  routes[routeId]?.waypoints?.forEach(async (waypoint) => {
    await deleteWavFile(waypoint.announcementFile1);
    await deleteWavFile(waypoint.announcementFile2);
  });

  routes.splice(routeId, 1);
  robot.routes = routes;

  robot.__user = req.user.forAudit();
  await robot.save();

  websocketNotifyRobot(robot, {
    robotId: robot._id,
    type: 'downloadRoutes',
    value: '',
  });

  res.status(StatusCodes.OK).json(robot.routes);
};

const copyRobotMapZones = async (req, res) => {
  const data = req.body;
  const { originUUID, robotId, sourceRobotId } = req.params;
  const dstRobot = await Robot.findById(robotId);
  const dstcnt = await RobotMap.countDocuments({ originUUID: originUUID, robot: robotId })
  if (dstcnt > 1) {
    res.status(StatusCodes.NOT_FOUND).json({ message: `There are more then 1 map with origin_uuid ${originUUID} for robot ${robotId}` });
    return;
  }
  const destRobotMap = await RobotMap.findOne({ originUUID: originUUID, robot: robotId })
  //console.log(destRobotMap)
  const srccnt = await RobotMap.countDocuments({ originUUID: originUUID, robot: sourceRobotId })
  if (srccnt > 1) {
    res.status(StatusCodes.NOT_FOUND).json({ message: `There are more then 1 map with origin_uuid ${originUUID} for robot ${sourceRobotId}` });
    return;
  }
  const srcRobotMap = await RobotMap.findOne({ originUUID: originUUID, robot: sourceRobotId })
  //console.log(srcRobotMap)

  if (!destRobotMap) {
    res.status(StatusCodes.NOT_FOUND).json({ message: 'Destination robot map not found' });
    return;
  }
  if (!srcRobotMap) {
    res.status(StatusCodes.NOT_FOUND).json({ message: 'Source robot map not found' });
    return;
  }
  if (destRobotMap._id.equals(srcRobotMap._id)) {
    res.status(StatusCodes.OK).json({ message: 'Source and destination maps are the same, no action taken.' });
    return;
  }
  destRobotMap.zones = srcRobotMap.zones
  await destRobotMap.save();
  sendZoneToRobot(dstRobot, destRobotMap)
  res.status(StatusCodes.OK).json({message: 'Zones copied successfully'});
}

const copyRoutes = async (req, res) => {
  const data = req.body;
  const { originUUID, robotId, sourceRobotId } = req.params;
  const destRobot = await findRobot(robotId);
  const srcRobot = await findRobot(sourceRobotId);
  const dstcnt = await RobotMap.countDocuments({ originUUID: originUUID, robot: robotId })
  if (dstcnt > 1) {
    res.status(StatusCodes.NOT_FOUND).json({ message: `There are more then 1 map with origin_uuid ${originUUID} for robot ${robotId}` });
    return;
  }
  const destRobotMap = await RobotMap.findOne({ originUUID: originUUID, robot: robotId })
  //console.log(destRobotMap)
  const srccnt = await RobotMap.countDocuments({ originUUID: originUUID, robot: sourceRobotId })
  if (srccnt > 1) {
    res.status(StatusCodes.NOT_FOUND).json({ message: `There are more then 1 map with origin_uuid ${originUUID} for robot ${sourceRobotId}` });
    return;
  }
  const srcRobotMap = await RobotMap.findOne({ originUUID: originUUID, robot: sourceRobotId })
  //console.log(srcRobotMap)
  if (!destRobotMap) {
    res.status(StatusCodes.NOT_FOUND).json({ message: 'Destination robot map not found' });
    return;
  }
  if (!srcRobotMap) {
    res.status(StatusCodes.NOT_FOUND).json({ message: 'Source robot map not found' });
    return;
  }
  if (destRobotMap._id.toString() === srcRobotMap._id.toString()) {
    res.status(StatusCodes.OK).json({ message: 'Source and destination maps are the same, no action taken.' });
    return;
  }
  srcRobot.routes.forEach((route) => {
    console.log(route.map, srcRobotMap._id, originUUID)
    if (route.map.equals(srcRobotMap._id)) {
      console.log("we coppy route: ", route.name)
      const newRoute = JSON.parse(JSON.stringify(route));
      newRoute._id = undefined; // Let MongoDB generate a new ID
      newRoute.map = destRobotMap._id;
      //console.log(newRoute)
      newRoute.waypoints.forEach((waypoint) => {
        waypoint._id = undefined; // Let MongoDB generate a new ID for waypoints as well
        waypoint.map = destRobotMap._id;        
      })
      destRobot.routes.push(newRoute);
    }
  });
  await destRobot.save();
  res.status(StatusCodes.OK).json({message: 'Routes copied successfully'});
}

const updateWaypoint = async (req, res) => {
  const data = req.body;
  const robotId = req.params.robotId;
  const routeId = req.params.routeId;
  const waypointId = req.params.waypointId;

  const robot = await findRobot(robotId);

  // robot.routes[routeId].ready = false;
  // await robot.save();

  const robotWaypoint = robot.routes[routeId].waypoints[waypointId];

  let announcementFile1 = robotWaypoint.announcementFile1;
  let announcementFile2 = robotWaypoint.announcementFile2;

  // first pass delete old WAV files
  if (
    (data.voice && robotWaypoint.voice !== data.voice) ||
    !data.announcementText1 ||
    (data.announcementText1 &&
      robotWaypoint.announcementText1 !== data.announcementText1)
  ) {
    await deleteWavFile(announcementFile1);
    announcementFile1 = undefined;
  }
  if (
    (data.voice && robotWaypoint.voice !== data.voice) ||
    !data.announcementText2 ||
    (data.announcementText2 &&
      robotWaypoint.announcementText2 !== data.announcementText2)
  ) {
    await deleteWavFile(announcementFile2);
    announcementFile2 = undefined;
  }

  // second pass regenerate WAV files if needed
  if (
    (data.voice && robotWaypoint.voice !== data.voice) ||
    (data.announcementText1 &&
      robotWaypoint.announcementText1 !== data.announcementText1)
  ) {
    if ((data.voice || robotWaypoint.voice) && data.announcementText1) {
      const file1 = await generateVoiceAndSaveByGridFS({
        voice: data.voice || robotWaypoint.voice,
        input: data.announcementText1,
        metadata: {
          contentType: 'audio/wav',
          ref: {
            model: 'Robot',
            path: `routes[${routeId}].waypoints[${waypointId}].announcementFile1`,
          },
        },
      });
      announcementFile1 = file1.id;
    }
  }

  if (
    (data.voice && robotWaypoint.voice !== data.voice) ||
    (data.announcementText2 &&
      robotWaypoint.announcementText2 !== data.announcementText2)
  ) {
    if ((data.voice || robotWaypoint.voice) && data.announcementText2) {
      const file2 = await generateVoiceAndSaveByGridFS({
        voice: data.voice || robotWaypoint.voice,
        input: data.announcementText2,
        metadata: {
          contentType: 'audio/wav',
          ref: {
            model: 'Robot',
            path: `routes[${routeId}].waypoints[${waypointId}].announcementFile2`,
          },
        },
      });

      announcementFile2 = file2.id;
    }
  }
  //console.log('announcementFile1: ', announcementFile1, 'announcementFile2: ', announcementFile2)
  robot.routes[routeId].waypoints[waypointId] = data;
  robot.routes[routeId].waypoints[waypointId].announcementFile1 =
    announcementFile1;
  robot.routes[routeId].waypoints[waypointId].announcementFile2 =
    announcementFile2;
  //  robot.routes[routeId].ready = true;

  robot.__user = req.user.forAudit();
  await robot.save();

  // const routes_ready = !robot.routes.some((route) => route.ready !== true)
  // if (routes_ready) {
  //   console.log('websocketNotifyRobot downloadRoutes')
  //   websocketNotifyRobot(robot, {
  //     robotId: robot._id,
  //     type: 'downloadRoutes',
  //     value: '',
  //   });
  // }

  res.status(StatusCodes.OK).json(robot.routes);
};

const deleteWaypoint = async (req, res) => {
  const robotId = req.params.robotId;
  const routeId = req.params.routeId;
  const waypointId = req.params.waypointId;

  const robot = await findRobot(robotId);
  const robotWaypoints = robot.routes[routeId].waypoints;

  await deleteWavFile(robotWaypoints[waypointId].announcementFile1);
  await deleteWavFile(robotWaypoints[waypointId].announcementFile2);

  robotWaypoints.splice(waypointId, 1);

  robot.routes[routeId].waypoints = robotWaypoints;

  robot.__user = req.user.forAudit();
  await robot.save();

  res.status(StatusCodes.OK).json(robot.routes);
};

const getGeneratedVoice = async (req, res) => {
  const robotId = req.params.robotId;
  const routeId = req.params.routeId;
  const waypointId = req.params.waypointId;

  const { announcementText1, announcementText2 } = req.query;

  let voiceKey = 'announcementText1';
  let fileKey = 'announcementFile1';

  if (announcementText2) {
    voiceKey = 'announcementText2';
    fileKey = 'announcementFile2';
  }

  const robot = await findRobot(robotId);
  const robotWaypoint = robot.routes[routeId].waypoints[waypointId];

  if (announcementText1 && !robotWaypoint[fileKey]) {
    throw new CustomError.NotFoundError('Voice file not found');
  }

  const readStream = await createGridFSReadStream(robotWaypoint[fileKey]);
  if (!readStream) {
    throw new CustomError.NotFoundError('Voice file not found');
  }

  res.set('Content-Type', 'audio/wav');
  res.set('Content-Disposition', `attachment; filename="voice.wav"`);

  readStream.pipe(res);
};

const generateAndGetVoice = async (req, res) => {
  const { voice, text } = req.query;

  const announcement = await openai.audio.speech.create({
    model: 'tts-1-hd',
    voice: voice,
    speed: 0.9,
    input: text,
  });

  const bufferAnnouncementText = Buffer.from(await announcement.arrayBuffer());

  res.set('Content-Type', 'audio/wav');
  res.set('Content-Disposition', `attachment; filename="voice.wav"`);

  res.send(bufferAnnouncementText);
};

const downloadRouteData = async (req, res, next) => {
  if (!req.robot) {
    throw new CustomError.BadRequestError(`Robot is not set`);
  }
  const robot = req.robot;
  robot.downloadRouteData(res, next);
};

const checkSoftwareUpdate = async (req, res) => {
  const robot = req.robot;
  if (!robot) throw new CustomError.BadRequestError(`Robot is not set`);

  //console.log(req.body);
  const current_version = req.body.current_version;
  if (!current_version || !Versions.validate(current_version)) {
    res.status(StatusCodes.NO_CONTENT).end();
    return;
  }
  if (robot.softwareUpdate) {
    const update = await SoftwareUpdates.findById(robot.softwareUpdate);
    //console.log(robot.softwareUpdate, update);
    const updateInfo = {
      new_version: update.version,
      update_url: update.file,
      notes: update.notes,
    };
    res.status(StatusCodes.OK).json(updateInfo);
    return;
  }
  let software_updates = await SoftwareUpdate.find({
    robots: robot.modelName,
    public: true,
  }).sort({ version: -1 });
  //console.log(software_updates)
  if (Versions.compareVersions(current_version, '3.0.0') == -1) {
    software_updates = software_updates.filter((sw) => {
      return Versions.compareVersions(sw.version, '3.0.0') == -1;
    });
  }
  if (software_updates.length == 0) {
    res.status(StatusCodes.NO_CONTENT).end();
    return;
  }
  const latest_version = software_updates[0];
  console.log(`Current version: ${current_version}, Latest version: ${latest_version.version}`);
  if (Versions.compareVersions(latest_version.version, current_version) == 1) {
    const updateInfo = {
      new_version: latest_version.version,
      update_url: latest_version.file,
      notes: latest_version.notes,
    };
    res.status(StatusCodes.OK).json(updateInfo);
  } else {
    res.status(StatusCodes.NO_CONTENT).end();
  }
};

module.exports = {
  getAllRobots,
  createRobot,
  updateStatus,
  getAuthToken,
  uploadEnvMapFile,
  downloadMapFile,
  downloadMapFiles,
  update,
  getById,
  envInfo,
  downloadDetectionModel,
  takeNextTask,
  uploadCameraSnapshot,
  getHistory,
  uploadImage,
  downloadImage,
  // uploadMap,
  // downloadMap,
  getTasksPoints,
  checkAuthToken,
  getTimeAllocation,
  waypoints,
  getRoutes,
  deleteRoute,
  updateWaypoint,
  deleteWaypoint,
  getGeneratedVoice,
  generateAndGetVoice,
  updateRoutes,
  updateWaypoints,
  downloadRouteData,
  checkSoftwareUpdate,
  getRobotInfo,
  navigateRobot,
  cancelRobotNavigation,
  startRobotRoute,
  getMapWithObjects,
  getAllRobotMaps,
  getRobotMapZones,
  updateRobotMapZones,
  updatePortal,
  copyRoutes,
  copyRobotMapZones,
  //cancelRobotRoute
};
