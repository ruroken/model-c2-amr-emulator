// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const ChargingEvent = require('../models/ChargingEvents');
const ChargingStation = require('../models/ChargingStation');
const Robot = require('../models/Robot');
const CustomError = require('../errors');
const { StatusCodes } = require('http-status-codes');
const dayjs = require('dayjs');
const {
  createPeriodData,
  fillPeriodData,
  EventTypes,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
} = require('../utils');
const { robotNotification } = require('../utils/notifications');

const getChargingEventById = async (req, res) => {
  const { id } = req.params;
  const chargingEvent = await ChargingEvent.findById(id).populate(
    ChargingEvent.populateArray()
  );
  res.status(StatusCodes.OK).json(chargingEvent);
};

const getChargingEvents = async (req, res) => {
  const { robotId, chargingStationId, companyId } = req.params;
  const query = {};
  if (robotId) query.robot = toObjectId(robotId);
  if (chargingStationId) query.station = toObjectId(chargingStationId);
  if (companyId) query.company = toObjectId(companyId);

  let filter = handlerRequestFilterQuery(req.query.filter);

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const doPage = Boolean(req.query.perPage && req.query.page);
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;

  if (filter.station) query.station = toObjectId(filter.station);
  if (filter.robot) query.robot = toObjectId(filter.robot);
  if (filter.date) {
    filter.date = new Date(filter.date);
    const secondDay = new Date(
      filter.date.getFullYear(),
      filter.date.getMonth(),
      filter.date.getDate() + 1
    );
    query.createdAt = { $gte: filter.date, $lte: secondDay };
  }
  if (filter.ids) {
    query._id = { $in: filter.ids };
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
  ];

  if (doPage) {
    pipeline.push({ $skip: skip }, { $limit: perPage });
  }

  let events = await ChargingEvent.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await ChargingEvent.countDocuments(query);

  if (typeof ChargingEvent.populateArray === 'function') {
    const restPopulate = ChargingEvent.populateArray().filter(
      (p) => p.path !== 'robot'
    );
    if (restPopulate.length) {
      await ChargingEvent.populate(events, restPopulate);
    }
  }

  res.status(StatusCodes.OK).json({ events, total });
};

const createChargingEvent = async (req, res) => {
  const { chargingStationId } = req.params;
  const { robotId, ...body } = req.body;
  const chargingStation = await ChargingStation.findById(chargingStationId);
  if (!chargingStation) {
    throw new CustomError.BadRequestError(
      `Charging Station with id ${chargingStationId} not found`
    );
  }
  body.station = chargingStationId;
  body.company = chargingStation.company;
  const robot = await Robot.findById(robotId);
  if (!robot) {
    throw new CustomError.BadRequestError(`Robot with id ${robotId} not found`);
  }

  if (
    chargingStation &&
    robot &&
    chargingStation &&
    !chargingStation.environment?.equals(robot.environment)
  ) {
    throw new CustomError.BadRequestError(
      `Charging Station and Robot environment does not match`
    );
  }
  const chargingEvent = new ChargingEvent({
    robot: robotId,
    station: chargingStationId,
    ...body,
  });
  await chargingEvent.save();
  robotNotification({
    robot,
    station: chargingStation,
    stationEvent: chargingEvent,
    eventType: EventTypes.chargingEvents,
  });
  res.status(StatusCodes.CREATED).json(chargingEvent);
};

const getChargingEventDashboard = async (req, res) => {
  const { id, robotId, companyId } = req.params;
  const { period = '7-days' } = req.query;
  const { data: emptyData, periodQuery } = createPeriodData({
    period,
    isYArray: true,
  });
  const query = { ...periodQuery };
  if (id) query._id = id;
  if (robotId) query.robot = robotId;
  if (companyId) query.company = companyId;

  let sort = { createdAt: -1 };
  const chargingEvents = await ChargingEvent.find(query)
    .select('_id createdAt')
    .sort(sort);
  const data = fillPeriodData({
    emptyData,
    period,
    elements: chargingEvents,
    isYArray: true,
    incrementField: '_id',
  });

  res.status(StatusCodes.OK).json(data);
};

const getChargingEventBatteryDashboard = async (req, res) => {
  const { robotId, companyId } = req.params;
  const { quantity = 30 } = req.query;
  const query = {};
  if (robotId) query.robot = robotId;
  if (companyId) query.company = companyId;

  let sort = { createdAt: -1 };
  const chargingEvents = await ChargingEvent.find(query)
    .select(
      '_id createdAt batteryIn batteryOut inTimestamp outTimestamp company robot station'
    )
    .sort(sort)
    .limit(quantity)
    .populate(ChargingEvent.populateArray());

  const total = chargingEvents.reduce(
    (acc, event) =>
      acc +
      ((new Date(event.outTimestamp).getTime() -
        new Date(event.inTimestamp).getTime()) /
        1000 /
        60 /
        60) *
        event.company?.costModule.chargeCost,
    0
  );
  const data = chargingEvents.map((chargingEvent) => ({
    x: chargingEvent.createdAt,
    y: [chargingEvent.batteryOut, 100, 0, chargingEvent.batteryIn],
    ...chargingEvent?._doc,
  }));

  res.status(StatusCodes.OK).json({ data, total });
};

module.exports = {
  getChargingEvents,
  createChargingEvent,
  getChargingEventById,
  getChargingEventDashboard,
  getChargingEventBatteryDashboard,
};
