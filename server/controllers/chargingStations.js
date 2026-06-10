// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const ChargingStation = require('../models/ChargingStation');
const Robot = require('../models/Robot');
const Environment = require('../models/Environment');
const Company = require('../models/Company');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const logger = require('../logger');
const { robotNotification } = require('../utils/notifications');
const {
  EventTypes,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');

const getAllStations = async (req, res) => {
  const { envId, companyId } = req.params;

  const query = {};
  if (envId) query.environment = toObjectId(envId);
  if (companyId) query.company = toObjectId(companyId);

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const isSelect = req.query.for === 'select';
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.perPage || 20);
  const isPaged = Boolean(req.query.page && req.query.perPage);
  const skip = (page - 1) * limit;

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.serialNumber) {
    const serialNumberQuery = createSafeRegexQuery('serialNumber', filter.serialNumber, 100);
    if (serialNumberQuery) query.serialNumber = serialNumberQuery;
  }
  if (filter.robot) query.robot = filter.robot;
  if (filter.envId) query.environment = toObjectId(filter.envId);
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
      $project: { _id: 1, serialNumber: 1, company: 1, environment: 1 },
    });
  } else {
    pipeline.push({ $project: { v: 0 } }); // эквивалент .select('-v')
  }

  let chargingStations = await ChargingStation.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await ChargingStation.countDocuments(query);

  if (!isSelect && typeof ChargingStation.populateArray === 'function') {
    const restPopulate = ChargingStation.populateArray().filter(
      (p) => !['company', 'environment'].includes(p.path)
    );
    if (restPopulate.length) {
      await ChargingStation.populate(chargingStations, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({
    chargingStations,
    total,
  });
};

const getStationById = async (req, res) => {
  const stationId = req.params.chargingStationId;

  const chargingStation = await ChargingStation.findById(stationId)
    .select('-v')
    .populate(ChargingStation.populateArray());
  if (!chargingStation) {
    throw new CustomError.BadRequestError(
      `Charging Station with id ${stationId} not found`
    );
  }

  res.status(StatusCodes.OK).json(chargingStation);
};

const updateStation = async (req, res) => {
  const stationId = req.params.chargingStationId;
  // chargingEvent: inTimestamp, outTimestamp, energyUsed, batteryIn, batteryOut, rate
  const { serialNumber, description, robotId, position, envId, chargingEvent } =
    req.body;
  const chargingStation = await ChargingStation.findById(stationId);

  if (!chargingStation)
    throw new CustomError.BadRequestError(
      `Charging Station with id ${stationId} not found`
    );
  if (robotId) {
    const robot = await Robot.findById(robotId)
      .select('-__v -authToken')
      .populate(Robot.populateArray());
    if (!robot)
      throw new CustomError.BadRequestError(
        `Robot with id ${robotId} not found`
      );
    logger.info('robot status', robot.status);
    chargingStation.robotPose = robot.status?.pose;
    if (chargingEvent) {
      const {
        inTimestamp,
        outTimestamp,
        energyUsed,
        batteryIn,
        batteryOut,
        rate,
      } = chargingEvent;
      chargingStation.events.push({
        robot: robotId,
        inTimestamp,
        outTimestamp,
        energyUsed,
        batteryIn,
        batteryOut,
        rate,
      });
      robotNotification({
        eventType: EventTypes.chargingEvents,
        station: chargingStation,
        robot,
        stationEvent: {
          serialNumber: chargingStation.serialNumber,
          inTimestamp,
          outTimestamp,
          energyUsed,
          batteryIn,
          batteryOut,
          rate,
        },
      });
    }
  }
  if (envId && !chargingStation.environment.equals(envId)) {
    const env = await Environment.findById(envId)
      .select('_id company')
      .populate(Environment.populateArray());
    if (!env)
      throw new CustomError.BadRequestError(
        `Environment with id ${envId} not found`
      );
    chargingStation.environment = envId;

    const company = await Company.findById(env.company?._id);
    chargingStation.company = company?._id;
  }
  if (serialNumber) chargingStation.serialNumber = serialNumber;
  if (description) chargingStation.description = description;
  if (position) chargingStation.position = position;
  chargingStation.__user = req.user.forAudit();
  await chargingStation.save();
  await chargingStation.populate(ChargingStation.populateArray());
  res.status(StatusCodes.OK).json(chargingStation);
};

const createStation = async (req, res) => {
  const { envId } = req.params;
  const env = await Environment.findById(envId).populate(
    Environment.populateArray()
  );
  if (!env)
    throw new CustomError.BadRequestError(
      `Environment with id ${envId} not found`
    );

  const company = await Company.findById(env.company);
  if (company) req.body.company = company._id;

  if (req.body.robotId) {
    const robot = await Robot.findById(req.body.robotId);
    if (!robot)
      throw new CustomError.BadRequestError(
        `Robot with id ${req.body.robotId} not found`
      );
    logger.info('robot status', robot.status);
    req.body.robotPose = robot.status?.pose;
  }

  req.body.environment = env._id;
  req.body.company = env.company;
  const chargingStation = new ChargingStation(req.body);
  chargingStation.__user = req.user.forAudit();
  await chargingStation.save();
  await chargingStation.populate(ChargingStation.populateArray());
  res.status(StatusCodes.CREATED).json(chargingStation);
};
const getChargingEvents = async (req, res) => {
  const { robotId, id } = req.params;
  const query = {};
  if (robotId) query['events.robot'] = robotId;
  if (id) query._id = id;
  let sort = {};
  if (req.query.sort) {
    try {
      sort = JSON.parse(req.query.sort);
    } catch (e) {
      console.error(`Incorrect sort parameter '${req.query.sort}'`);
    }
  }
  let filter = {};

  if (req.query.filter) {
    try {
      filter = JSON.parse(req.query.filter);
    } catch (e) {
      console.error(`Incorrect filter parameter '${req.query.filter}'`);
    }
  }

  if (filter.robot) Object.assign(query, { 'events.robot': filter.robot });
  if (filter.chargingStation) query._id = filter.chargingStation;
  // Not working
  if (filter.date) {
    filter.date = new Date(filter.date);
    const secondDay = new Date(
      filter.date.getFullYear(),
      filter.date.getMonth(),
      filter.date.getDate() + 1
    );
    query['events.createdAt'] = { $gte: filter.date, $lte: secondDay };
  }
  // console.log('query', query)
  // TODO: filters by - robot, station, date (конкретный день)

  const qs = ChargingStation.find(query).populate({
    path: 'events',
    populate: { path: 'robot', select: '_id serialNumber' },
  });
  if (req.query.perPage && req.query.page) {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.perPage);
    qs.skip(limit * (page - 1)).limit(limit);
  }
  qs.select('events serialNumber');

  const chargingEvents = await qs.exec();
  const reduceData = chargingEvents.reduce((a, b) => {
    return [
      ...a,
      ...b?.events.map((event) => ({
        ...event._doc,
        serialNumber: b.serialNumber,
        stationId: b._id,
      })),
    ];
  }, []);
  //console.log('chargingEvents', chargingEvents);
  res
    .status(StatusCodes.OK)
    .json({ chargingEvents: reduceData, total: reduceData.length });
};
module.exports = {
  getAllStations,
  getStationById,
  updateStation,
  createStation,
  getChargingEvents,
};
