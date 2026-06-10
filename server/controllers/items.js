// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const Item = require('../models/Item');
const Company = require('../models/Company');
const Robot = require('../models/Robot');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const {
  dashfy,
  safeParse,
  toObjectId,
  handlerRequestFilterQuery,
  createSafeRegexQuery,
} = require('../utils');

const default_select = '-v';
const getAllItems = async (req, res) => {
  //  console.log(req.params, req.query, req.body)
  const { companyId } = req.params;
  const query = {};

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.perPage) || 20;
  const skip = (page - 1) * limit;
  const doPage = req.query.page && req.query.perPage;

  const isSelect = req.query.for === 'select';
  const buildExclude = (s) => {
    const proj = {};
    if (!s) return proj;
    String(s)
      .split(' ')
      .forEach((t) => {
        if (t && t[0] === '-') proj[t.slice(1)] = 0;
      });
    return proj;
  };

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
  ];

  if (doPage) {
    pipeline.push({ $skip: skip }, { $limit: limit });
  }

  if (isSelect) {
    pipeline.push({ $project: { _id: 1, name: 1, company: 1 } });
  } else {
    pipeline.push({ $project: buildExclude(default_select) });
  }

  let items = await Item.aggregate(pipeline).collation({
    locale: 'en',
    strength: 1,
  });
  const total = await Item.countDocuments(query);

  if (!isSelect && typeof Item.populateArray === 'function') {
    const rest = Item.populateArray().filter((p) => p.path !== 'company');
    if (rest.length) {
      await Item.populate(items, rest);
    }
  }

  res.status(StatusCodes.OK).json({ items, total });
};

const createItem = async (req, res) => {
  //console.log(req.body, req.params, req.query)
  const companyId = req.body.companyId || req.params.companyId;
  const company = await Company.findOne({ _id: companyId });
  if (!company) {
    throw new CustomError.BadRequestError(
      `Company with id ${companyId} not found`
    );
  }
  req.body.company = company._id;
  req.body.detectionLabel = req.body.detectionLabel;

  // const alreadyExists = await Company.findOne({ name });
  // if (alreadyExists) {
  //   throw new CustomError.BadRequestError('name already exists');
  // }
  const item = new Item(req.body);
  item.__user = req.user.forAudit();
  await item.save();
  await item.populate(Item.populateArray());
  res.status(StatusCodes.CREATED).json(item);
};

const getById = async (req, res) => {
  //console.log(req.params)
  const id = req.params.itemId;
  const item = await Item.findOne({ _id: id })
    .select(default_select)
    .populate(Item.populateArray());
  if (!item) {
    throw new CustomError.BadRequestError(`item with id ${id} not found`);
  }
  res.status(StatusCodes.OK).json(item);
};

const update = async (req, res) => {
  // console.log(req.params, req.body)
  const itemId = req.params.itemId;
  const {
    description,
    name,
    detectionLabel,
    shapeHint,
    companyId,
    weight,
    pressure,
  } = req.body;

  const company = await Company.findOne({ _id: companyId });
  if (!company) {
    throw new CustomError.BadRequestError(
      `Company with id ${companyId} not found`
    );
  }

  const item = await Item.findOne({ _id: itemId }).populate(
    Item.populateArray()
  );
  if (!item) {
    throw new CustomError.BadRequestError(`Item with id ${itemId} not found`);
  }

  if (description) item.description = description;
  if (name) item.name = name;
  if (detectionLabel) item.detectionLabel = detectionLabel;
  if (shapeHint) item.shapeHint = shapeHint;
  if (companyId) item.company = companyId;
  if (weight) item.weight = weight;
  if (pressure) item.pressure = pressure;

  item.__user = req.user.forAudit();
  await item.save();
  res.status(StatusCodes.OK).json(item);
};

module.exports = {
  getAllItems,
  createItem,
  getById,
  update,
};
