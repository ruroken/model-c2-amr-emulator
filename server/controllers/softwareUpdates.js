// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const SoftwareUpdates = require('../models/SoftwareUpdates');
const { StatusCodes } = require('http-status-codes');
const Robot = require('../models/Robot');
const ServiceRequests = require('../models/ServiceRequests');
const CustomError = require('../errors');
const { handlerRequestFilterQuery } = require('../utils');

const getAllSoftwareUpdates = async (req, res) => {
  const query = {};
  //console.log(req.body, req.query)
  let sort = { version: -1 };

  if (req.query.sort) {
    try {
      sort = JSON.parse(req.query.sort);
    } catch (e) {
      console.error(`Incorrect sort parameter '${req.query.sort}'`);
    }
  }

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.modelName) query.robots = filter.modelName;

  const qs = SoftwareUpdates.find(query)
    .populate(SoftwareUpdates.populateArray())
    .sort(sort);

  if (req.query.for === 'select') {
    qs.select('_id version');
  }

  if (req.query.page && req.query.perPage) {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.perPage);
    qs.skip(limit * (page - 1))
      .limit(limit)
      .sort(sort);
  }

  const softwareUpdates = await qs.exec();
  const total = await SoftwareUpdates.countDocuments(query);

  res.status(StatusCodes.OK).json({ softwareUpdates, total });
};

const createSoftwareUpdate = async (req, res) => {
  const { body } = req;

  const softwareUpdates = new SoftwareUpdates(body);

  await softwareUpdates.save();
  await softwareUpdates.populate(SoftwareUpdates.populateArray());

  res.status(StatusCodes.CREATED).json(softwareUpdates);
};

const getSoftwareUpdateById = async (req, res) => {
  const { id } = req.params;

  const qs = await SoftwareUpdates.findById(id).populate(
    SoftwareUpdates.populateArray()
  );

  const softwareUpdate = await qs.exec();

  res.status(StatusCodes.OK).json(softwareUpdate);
};

const updateSoftwareUpdates = async (req, res) => {
  const { id } = req.params;
  const { body } = req;
  const qs = SoftwareUpdates.findByIdAndUpdate(id, body, {
    new: true,
  }).populate(SoftwareUpdates.populateArray());

  const softwareUpdate = await qs.exec();

  res.status(StatusCodes.OK).json(softwareUpdate);
};

const deleteSoftwareUpdates = async (req, res) => {
  try {
    const { id } = req.params;

    const deleteRes = await SoftwareUpdates.findByIdAndDelete(id);

    res.status(200).json(deleteRes);
  } catch (err) {
    throw new CustomError.BadRequestError(
      'Error during software update delete'
    );
  }
};

module.exports = {
  getAllSoftwareUpdates,
  createSoftwareUpdate,
  updateSoftwareUpdates,
  deleteSoftwareUpdates,
  getSoftwareUpdateById,
};
