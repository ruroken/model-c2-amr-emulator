// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const ServiceSchedule = require('../models/ServiceSchedule');
const { StatusCodes } = require('http-status-codes');
const { IntervalType, IntervalStatuses } = require('../utils/serviceShedule');
const CustomError = require('../errors');
const cron = require('node-cron');
const DateTime = require('luxon').DateTime;
const Robot = require('../models/Robot');
const ServiceRequestsController = require('../controllers/serviceRequests');
const { escapeRegExp } = require('../utils');

const getAllServiceSchedule = async (req, res) => {
  const { name, robot, intervalTime, intervalType, recurrent } = req.query;
  const query = {};

  let sort = { createdAt: -1 };

  if (req.query.sort) {
    try {
      sort = JSON.parse(req.query.sort);
    } catch (e) {
      console.error(`Incorrect sort parameter '${req.query.sort}'`);
    }
  }

  if (name) query.name = new RegExp(escapeRegExp(name), 'i');
  if (robot) query.robot = robot;
  if (intervalTime) query.intervalTime = intervalTime;
  if (intervalType) query.intervalType = intervalType;
  if (recurrent) query.recurrent = recurrent;

  const qs = ServiceSchedule.find(query)
    .populate(ServiceSchedule.populateArray())
    .sort(sort);

  if (req.query.page && req.query.perPage) {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.perPage);
    qs.skip(limit * (page - 1))
      .limit(limit)
      .sort(sort);
  }
  //console.log(filter, query)
  const serviceSchedule = await qs.exec();
  const total = await ServiceSchedule.countDocuments(query);

  //console.log(tasks, total)
  res.status(StatusCodes.OK).json({ serviceSchedule, total });
};

const createServiceSchedule = async (req, res) => {
  const { body } = req;

  if (req.user) {
    body.createdBy = req.user._id;
  }

  const serviceSchedule = new ServiceSchedule(body);

  await serviceSchedule.save();
  await serviceSchedule.populate(ServiceSchedule.populateArray());

  res.status(StatusCodes.CREATED).json(serviceSchedule);
};

const getAllServiceScheduleTypes = (req, res) => {
  res.status(StatusCodes.OK).json(IntervalType.All);
};

const getByIdServiceSchedule = async (req, res) => {
  const { id } = req.params;
  const serviceSchedule = await ServiceSchedule.findById(id).populate(
    ServiceSchedule.populateArray()
  );

  if (!serviceSchedule) {
    throw new CustomError.NotFoundError(
      `Service schedule with id ${id} not found`
    );
  }

  res.status(StatusCodes.OK).json(serviceSchedule);
};

const updateServiceSchedule = async (req, res) => {
  const { id } = req.params;
  const { body } = req;

  if (body?.intervalType) {
    const isCorrectType = IntervalType.All.some(
      (type) => type === body.intervalType
    );

    if (!isCorrectType)
      throw new CustomError.BadRequestError('Not valid interval type');
  }

  if (body?.recurrent && typeof body?.recurrent === 'boolean') {
    body.status ||= IntervalStatuses.Active;
  }

  const qs = ServiceSchedule.findByIdAndUpdate(id, body, {
    new: true,
  }).populate(ServiceSchedule.populateArray());

  const serviceSchedule = await qs.exec();

  res.status(StatusCodes.OK).json(serviceSchedule);
};

const deleteServiceSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const deleteRes = await ServiceSchedule.findByIdAndDelete(id);
    res.status(200).json({ deleteRes });
  } catch (err) {
    throw new CustomError.BadRequestError('Error during user delete');
  }
};

//CRON FOR SERVICE SCHEDULE
cron.schedule('0 0 * * *', async () => {
  const services = await ServiceSchedule.find({
    intervalType: IntervalType.Days,
  })
    .populate(ServiceSchedule.populateArray())
    .exec();

  for (const service of services) {
    if (service?.status !== IntervalStatuses.Active) return;

    const currentDate = new Date(Date.now()).toISOString();
    const updateDate = new Date(service?.updatedAt).toISOString();

    const end = DateTime.fromISO(currentDate);
    const start = DateTime.fromISO(updateDate);
    const diff = end.diff(start, ['days']).toObject();

    if (diff.days < service?.intervalTime) return;

    const robotIds = await Robot.find({ model: service?.robot })
      .select('_id company')
      .exec();

    for (const robotId of robotIds) {
      await ServiceRequestsController.createServiceRequests({
        robot: robotId?._id,
        company: robotId?.company,
        serviceSchedule: service?.id,
        description: service?.instructions || '',
        category: 'Scheduled',
        type: 'Be Technician',
      });
    }

    if (!service?.recurrent) {
      await ServiceSchedule.findByIdAndUpdate(service.id, {
        status: IntervalStatuses.Finished,
      });
    } else {
      await ServiceSchedule.findByIdAndUpdate(service.id, {
        updatedAt: Date.now(),
      });
    }
  }
});

module.exports = {
  getAllServiceSchedule,
  createServiceSchedule,
  getAllServiceScheduleTypes,
  deleteServiceSchedule,
  updateServiceSchedule,
  getByIdServiceSchedule,
};
