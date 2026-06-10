// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const { StatusCodes } = require('http-status-codes');
const {
  formatDateAndTime,
  safeParse,
  toObjectId,
  createSafeRegexQuery,
  handlerRequestFilterQuery,
} = require('../utils');
const History = require('../db/audit-trail/auditModel').model;
const User = require('../models/User');

// Maps Mongoose model name (stored in collectionName) → MongoDB collection name
const MODEL_COLLECTION_MAP = {
  Robot:          { collection: 'robots',          nameField: 'serialNumber' },
  Task:           { collection: 'tasks',            nameField: 'name' },
  User:           { collection: 'users',            nameField: 'username' },
  Item:           { collection: 'items',            nameField: 'name' },
  Workspace:      { collection: 'workspaces',       nameField: 'name' },
  Company:        { collection: 'companies',        nameField: 'name' },
  Environment:    { collection: 'environments',     nameField: 'name' },
  ChargingStation:{ collection: 'chargingstations', nameField: 'name' },
  RobotMap:       { collection: 'robotmaps',        nameField: 'name' },
  RobotModel:     { collection: 'robotmodels',      nameField: 'name' },
  TaskType:       { collection: 'tasktypes',        nameField: 'name' },
  TaskTemplate:   { collection: 'tasktemplates',    nameField: 'name' },
};

function buildRefLookups() {
  const lookups = [];
  const ifNullChain = [];

  for (const [modelName, { collection, nameField }] of Object.entries(MODEL_COLLECTION_MAP)) {
    const asField = `_ref_${modelName}`;
    lookups.push({
      $lookup: {
        from: collection,
        let: { id: '$collectionId', cn: '$collectionName' },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ['$_id', '$$id'] },
            { $eq: ['$$cn', modelName] },
          ]}}},
          { $project: { [nameField]: 1 } },
        ],
        as: asField,
      },
    });
    ifNullChain.push({ $arrayElemAt: [`$${asField}.${nameField}`, 0] });
  }

  // Build nested $ifNull chain
  let nameExpr = null;
  for (let i = ifNullChain.length - 1; i >= 0; i--) {
    nameExpr = nameExpr === null
      ? ifNullChain[i]
      : { $ifNull: [ifNullChain[i], nameExpr] };
  }

  const refFields = Object.keys(MODEL_COLLECTION_MAP).map(m => `_ref_${m}`);
  const projectOut = Object.fromEntries(refFields.map(f => [f, 0]));

  return { lookups, nameExpr, projectOut };
}

const getAllHistory = async (req, res) => {
  const { companyId, userId } = req.params;

  const sortObj = safeParse(req.query.sort, { createdAt: -1 });
  const isPaged = Boolean(req.query.page && req.query.perPage);
  const page = Number(req.query.page || 1);
  const perPage = Number(req.query.perPage || 20);
  const skip = (page - 1) * perPage;

  const query = {};
  if (companyId) query.company = toObjectId(companyId);
  if (userId) query.user = toObjectId(userId);

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.username) {
    const usernameQuery = createSafeRegexQuery('username', filter.username, 50);
    const regex = usernameQuery ? usernameQuery : null;
    const userIds = await User.distinct('_id', { username: regex });
    query.user = userIds.length ? { $in: userIds } : { $in: [] };
  }
  if (filter.dateFrom) {
    const from = new Date(filter.dateFrom);
    if (!isNaN(from)) query.createdAt = { ...(query.createdAt || {}), $gte: from };
  }
  if (filter.dateTo) {
    const to = new Date(filter.dateTo);
    if (!isNaN(to)) query.createdAt = { ...(query.createdAt || {}), $lte: to };
  }

  const { lookups, nameExpr, projectOut } = buildRefLookups();

  const pipeline = [
    { $match: query },
    {
      $lookup: {
        from: 'users',
        let: { id: '$user' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$id'] } } },
          { $project: { _id: 1, username: 1 } },
        ],
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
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

  if (isPaged) {
    pipeline.push({ $skip: skip }, { $limit: perPage });
  }

  // Ref lookups run only on the paged slice
  pipeline.push(...lookups);
  pipeline.push({ $addFields: { name: nameExpr } });
  pipeline.push({ $project: projectOut });

  const { settings } = req.user;

  const [history, total] = await Promise.all([
    History.aggregate(pipeline).collation({ locale: 'en', strength: 1 }),
    History.countDocuments(query),
  ]);

  const result = history.map((el) => ({
    ...el,
    createdAt: formatDateAndTime(el.createdAt, settings.dateFormat, settings.timeFormat),
  }));

  res.status(StatusCodes.OK).json({ history: result, total });
};

module.exports = {
  getAllHistory,
};
