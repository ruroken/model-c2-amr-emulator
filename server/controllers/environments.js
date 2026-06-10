// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const Company = require('../models/Company');
const Environment = require('../models/Environment');
const Workspace = require('../models/Workspace');
const Robot = require('../models/Robot');
const ChargingStation = require('../models/ChargingStation');
const MovementChunk = require('../models/MovementChunk');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const {
  getEnvironmentPins,
  flattenArr,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');
const logger = require('../logger');
const { Types } = require('mongoose');
const {
  getGridFSFiles,
  createGridFSReadStream,
} = require('../db/gridfs-service');

const default_select = '-v';
const mapSelect =
  '_id mapDescr mapImage serialNumber name positions robotPose status environment currentTask currentTask';

const getAllEnvironments = async (req, res) => {
  const { companyId } = req.params;

  const query = {};

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const isSelect = req.query.for === 'select';
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.perPage || 20);
  const skip = (page - 1) * limit;

  if (companyId) {
    query.company = toObjectId(companyId);
  }

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.companyId) query.company = toObjectId(filter.companyId);
  if (filter.name) {
    const nameQuery = createSafeRegexQuery('name', filter.name, 100);
    if (nameQuery) query.name = nameQuery;
  }
  if (filter.descr) {
    const descriptionQuery = createSafeRegexQuery('description', filter.descr, 200);
    if (descriptionQuery) query.description = descriptionQuery;
  }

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
    { $limit: limit },
  ];

  if (isSelect) {
    pipeline.push({ $project: { _id: 1, name: 1, company: 1 } });
  } else {
    const exclude = {};
    String(default_select)
      .split(' ')
      .forEach((token) => {
        if (token && token[0] === '-') exclude[token.slice(1)] = 0;
      });
    pipeline.push({ $project: { ...exclude } });
  }

  const environments = await Environment.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });

  const total = await Environment.countDocuments(query);

  if (!isSelect && typeof Environment.populateArray === 'function') {
    const rest = Environment.populateArray().filter(
      (p) => p.path !== 'company'
    );

    if (rest.length) await Environment.populate(environments, rest);
  }

  //console.log(environments);
  res.status(StatusCodes.OK).json({ environments, total });
};

const createEnvironment = async (req, res) => {
  //  console.log(req.body)
  const companyId = req.body.companyId || req.params.companyId;
  const company = await Company.findOne({ _id: companyId });
  if (!company) {
    throw new CustomError.BadRequestError(
      `Company with id ${companyId} not found`
    );
  }
  req.body.company = company._id;
  req.body.__user = req.user.forAudit();
  // const alreadyExists = await Company.findOne({ name });
  // if (alreadyExists) {
  //   throw new CustomError.BadRequestError('name already exists');
  // }

  const env = await Environment.create(req.body);
  await env.populate(Environment.populateArray());
  res.status(StatusCodes.CREATED).json(env);
};

const update = async (req, res) => {
  const envId = req.params.envId;
  const { description, name } = req.body;

  const env = await Environment.findOne({ _id: envId });
  if (!env) {
    throw new CustomError.BadRequestError(
      `Environment with id ${envId} not found`
    );
  }

  if (description) env.description = description;
  if (name) env.name = name;

  env.__user = req.user.forAudit();
  await env.save();
  await env.populate(Environment.populateArray());
  res.status(StatusCodes.OK).json(env);
};

const getById = async (req, res) => {
  //console.log(req.params)
  const id = req.params.envId;
  const env = await Environment.findOne({ _id: id })
    .select(default_select)
    .populate(Environment.populateArray());
  if (!env) {
    throw new CustomError.BadRequestError(
      `Environment with id ${id} not found`
    );
  }
  res.status(StatusCodes.OK).json(env);
};

const uploadMap = async (req, res, next) => {
  //  console.log(req.params, req.query)
  const { envId } = req.params;
  const env = await Environment.findOne({ _id: envId }).populate(
    Environment.populateArray()
  );
  if (!env) {
    throw new CustomError.BadRequestError(
      `Environment with id ${envId} not found`
    );
  }
  env.__user = req.user.forAudit();

  try {
    await env.uploadMap(req);
  } catch (err) {
    logger.error({ message: err.message, color: 'red' });
    return next(err);
  }

  res.status(StatusCodes.OK).json(env);
};

const downloadMap = async (req, res, next) => {
  const { envId } = req.params;
  const env = await Environment.findOne({ _id: envId });
  if (!env) {
    throw new CustomError.BadRequestError(
      `Environment with id ${envId} not found`
    );
  }
  if (!env.mapFile) {
    throw new CustomError.NotFoundError(
      `MapFile for environment ${env.name} not found`
    );
  }

  env.downloadMap(res, next);
};

const getMapWithObjects = async (req, res) => {
  // filters ?
  const {} = req.query;

  const { envId, robotId, wsId, chargingStationId, movementId } = req.params;

  const query = {
    _id: [envId, robotId, wsId, chargingStationId, movementId].filter(Boolean),
  };

  let result = { pins: [] };

  const model = envId
    ? Environment
    : robotId
    ? Robot
    : wsId
    ? Workspace
    : chargingStationId
    ? ChargingStation
    : movementId
    ? MovementChunk
    : null;

  if (model) {
    const [object] = await model
      .find(query)
      .select(mapSelect)
      .populate(model.populateArray());
    if (object) {
      if (model == Robot) {
        const mapData = await getGridFSFiles(object.mapImage);
        const mapImage = await createGridFSReadStream(object.mapImage);
        const env = await Environment.findById(object.environment);

        if (mapData && mapImage) {
          var mapbufs = [];
          mapImage.on('data', (data) => {
            mapbufs.push(Buffer.from(data));
          });
          mapImage.on('close', () => {
            result = {
              ...result,
              image: {
                data: Buffer.concat(mapbufs).toString('base64'),
                type: mapData.metadata?.contentType || mapData.contentType,
              },
              env,
              ...(!envId ? { currentObject: object } : {}),
            };
            res.status(StatusCodes.OK).json(result);
          });
          mapImage.on('error', () => {
            res
              .status(StatusCodes.NOT_FOUND)
              .json({ msg: 'Robot map not found' });
          });
        } else {
          res
            .status(StatusCodes.NOT_FOUND)
            .json({ msg: 'Robot map not found' });
        }
      } else {
        const env = envId
          ? object
          : await Environment.findById(object.environment);
        const mapData = await getGridFSFiles(env.mapImage);
        const mapImage = await createGridFSReadStream(env.mapImage);

        if (mapData && mapImage) {
          var mapbufs = [];
          mapImage.on('data', (data) => {
            mapbufs.push(Buffer.from(data));
          });
          mapImage.on('close', () => {
            result = {
              ...result,
              image: {
                data: Buffer.concat(mapbufs).toString('base64'),
                type: mapData.metadata?.contentType || mapData.contentType,
              },
              env,
              ...(!envId ? { currentObject: object } : {}),
            };

            const requests = [
              getEnvironmentPins(envId || object.environment, Workspace, 0),
              getEnvironmentPins(
                envId || object.environment,
                ChargingStation,
                1
              ),
              getEnvironmentPins(envId || object.environment, Robot, 2),
            ];

            Promise.all(requests.map((r) => r())).then((pins) => {
              result.pins = flattenArr(pins).filter(Boolean);

              res.status(StatusCodes.OK).json(result);
            });
          });
          mapImage.on('error', () => {
            res
              .status(StatusCodes.NOT_FOUND)
              .json({ msg: 'Environment map not found' });
          });
        } else {
          res
            .status(StatusCodes.NOT_FOUND)
            .json({ msg: 'Environment map not found' });
        }
      }
    }
  }
};

module.exports = {
  getAllEnvironments,
  createEnvironment,
  uploadMap,
  downloadMap,
  getById,
  update,
  getMapWithObjects,
};
