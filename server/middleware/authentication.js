// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const User = require('../models/User');
const Robot = require('../models/Robot');
const Environment = require('../models/Environment');
const Workspace = require('../models/Workspace');
const Item = require('../models/Item');
const Task = require('../models/Task');
const ChargingStation = require('../models/ChargingStation');
const MovementChunk = require('../models/MovementChunk');
const Snapshot = require('../models/Snapshot');
const { Role } = require('../utils');

const CustomError = require('../errors');
const { verifyAccessToken } = require('../utils/jwtCookies');
const logger = require('../logger');

const getAccessToken = (req) => {
  let token;
  const authorization = req.headers['authorization'];

  if (authorization) token = authorization.split(' ')[1];

  if (!token) token = req.cookies.accessToken;

  return token;
};

const getUserFromRequest = async (req) => {
  const token = getAccessToken(req);

  if (!token)
    throw new CustomError.UnauthenticatedError('access token is missing');

  const payload = await verifyAccessToken(token);

  const user = await User.findOne({ _id: payload?.sub }).select(
    `${
      req.url !== '/updatePassword' ? '-password' : ''
    } -__v -resetPasswordToken -resetPasswordExpires -refreshToken`
  );

  if (!user) {
    console.error('getUserFromRequest -> bad token : ', payload);
    throw new CustomError.UnauthenticatedError('Bad access token');
  }

  return user;
};

const authenticateUser = async (req, res, next) => {
  req.user = await getUserFromRequest(req);
  next();
};

const canAccessCompany = async (req, res, next) => {
  if (!req.user) {
    throw new CustomError.UnauthenticatedError('Cannot access this compnay');
  }
  //console.log("req.paras", req.params)
  if (req.user.role === Role.Admin) {
    return next();
  }
  if (!req.user.company) {
    throw new CustomError.UnauthorizedError(
      `${JSON.stringify(req.user)} Cannot access this company`
    );
  }
  const {
    companyId,
    envId,
    wsId,
    robotId,
    itemId,
    taskId,
    chargingStationId,
    movementChunkId,
    snapshotId,
  } = req.params;

  if (companyId && req.user.company.equals(companyId)) {
    return next();
  }

  if (envId) {
    const env = await Environment.findOne({ _id: envId });
    if (env && req.user.company.equals(env.company)) return next();
  }
  if (wsId) {
    const ws = await Workspace.findOne({ _id: wsId }).populate({
      path: 'environment',
      select: 'company',
    });
    if (ws && req.user.company.equals(ws.environment.company)) return next();
  }
  if (robotId) {
    const robot = await Robot.findOne({ _id: robotId });
    if (robot && req.user.company.equals(robot.company)) return next();
  }
  if (itemId) {
    const item = await Item.findOne({ _id: itemId });
    if (item && req.user.company.equals(item.company)) return next();
  }
  if (taskId) {
    const task = await Task.findOne({ _id: taskId });
    if (task && req.user.company.equals(task.company)) return next();
  }

  if (chargingStationId) {
    const chargingStation = await ChargingStation.findById(chargingStationId);
    if (chargingStation && req.user.company.equals(chargingStation.company)) {
      return next();
    }
  }

  if (movementChunkId) {
    const movementChunk = await MovementChunk.findById(movementChunkId);
    if (movementChunk && req.user.company.equals(movementChunk.company)) {
      return next();
    }
  }

  if (snapshotId) {
    const snapshot = await Snapshot.findById(snapshotId).populate([
      { path: 'robot', populate: { path: 'company', select: '_id' } },
    ]);
    if (snapshot && req.user.company.equals(snapshot.robot.company)) {
      return next();
    }
  }
  // if (robotSN) {
  //   const robot = await Robot.findOne({'serialNumber' : robotSN});
  //   //console.log(robotSN, robot);
  //   if (robot && req.user.company.equals(robot.company)) return next();
  // }

  throw new CustomError.UnauthorizedError(
    `${JSON.stringify(req.params)} Cannot access this company`
  );
};

const authenticateRobot = async (req, res, next) => {
  let token;
  // check header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    throw new CustomError.UnauthenticatedError('Authentication Invalid');
  }

  try {
    const { robotId } = await verifyAccessToken(token);
    const robot = await Robot.findOne({ _id: robotId });
    if (!robot) {
      throw new CustomError.UnauthenticatedError(
        `Robot with id ${robotId} does not exist.`
      );
    }
    await robot.populate(Robot.populateArray())
    if (robot.authToken != token) {
      throw new CustomError.UnauthenticatedError(
        `Authentication token for robot ${robot.serialNumber} has expired.`
      );
    }
    logger.info(`Token robot login ${robot.serialNumber}`);
    req.robot = robot;
    next();
  } catch (error) {
    console.error(error);
    throw new CustomError.UnauthenticatedError('Authentication Invalid');
  }
};

const authorizePermissions = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new CustomError.UnauthorizedError(
        'Unauthorized to access this route'
      );
    }
    next();
  };
};

// const authorizeForSelect = (req, res, next) => {
//   if (req.user && req.query.for === 'select') return next('router')
//   next();
// };

const authorizeForSelectOrPermissions = (...roles) => {
  return (req, res, next) => {
    if (req.user && req.query.for === 'select') return next();
    if (!roles.includes(req.user.role)) {
      throw new CustomError.UnauthorizedError(
        'Unauthorized to access this route'
      );
    }
    next();
  };
};
const authorizeMeOrPermissions = (...roles) => {
  return (req, res, next) => {
    if (req.user && req.params.id && req.user._id.equals(req.params.id))
      return next();
    if (!roles.includes(req.user.role)) {
      throw new CustomError.UnauthorizedError(
        'Unauthorized to access this route'
      );
    }
    next();
  };
};

module.exports = {
  authenticateUser,
  authorizePermissions,
  authenticateRobot,
  canAccessCompany,
  authorizeMeOrPermissions,
  authorizeForSelectOrPermissions,
};
