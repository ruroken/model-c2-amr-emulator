// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const SystemSettings = require('../models/SystemSettings');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const {DateFormat, TimeFormat, NumberFormat, NumberSeparator, MeasurementUnits, InactivityTimeout} = require("../utils");


const getSystemSettings = async (req, res) => {
  const qs = SystemSettings.findOne();
  const systemSettings = await qs.exec();
  res.status(StatusCodes.OK).json(systemSettings);
}

const getSystemSettingsOptions = async (req, res) => {
  try {
    res.status(StatusCodes.OK).json({
      dateFormat: DateFormat.All.map((format) => ({ label: format, value: format })),
      timeFormat: TimeFormat.All.map((format) => ({ label: format, value: format })),
      numberFormat: NumberFormat.All.map((format) => ({ label: format, value: format })),
      numberSeparator: NumberSeparator.All.map((format) => ({ label: format, value: format })),
      measurement: MeasurementUnits.All.map((meas) => ({ label: meas, value: meas })),
      inactivityTimeout: InactivityTimeout.All.map((format) => ({ label: format, value: format }))
    });
  } catch (err) {
    throw new CustomError.BadRequestError('Settings options not found');
  }
}

const updateSystemSettings = async(req, res) => {
  const {body} = req;

  const systemSettings = await SystemSettings.findOne();

  if (!systemSettings) {
    throw new CustomError.BadRequestError(`System settings not found`);
  }

  if(Object.keys(body).length) {
    Object.entries(body).forEach(([key, value]) => {
      systemSettings[key] = value;
    });
  }

  await systemSettings.save();

  res.status(StatusCodes.OK).json(systemSettings);
}


module.exports = {
  getSystemSettings,
  updateSystemSettings,
  getSystemSettingsOptions,
};

