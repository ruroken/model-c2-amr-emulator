// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const Company = require('../models/Company');
const Environment = require('../models/Environment');
const { StatusCodes } = require('http-status-codes');
const CustomError = require('../errors');
const logger = require('../logger');
const { handlerRequestFilterQuery, createSafeRegexQuery } = require('../utils');

const findCompany = async (companyId) => {
  const company = await Company.findOne({ _id: companyId });
  if (!company) {
    throw new CustomError.BadRequestError(
      `Company with id ${companyId} not found`
    );
  }
  return company;
};

const default_select = '-v';
const getAllCompanies = async (req, res) => {
  //console.log(req.params, req.query)
  const query = {};
  let sort = { createdAt: -1 };
  if (req.query.sort) {
    try {
      sort = JSON.parse(req.query.sort);
    } catch (e) {
      logger.error(`Incorrect sort parameter '${req.query.sort}'`);
    }
  }

  let filter = handlerRequestFilterQuery(req.query.filter);

  if (filter.name) {
    const nameQuery = createSafeRegexQuery('name', filter.name, 100);
    if (nameQuery) query.name = nameQuery;
  }
  if (filter.contact_name) {
    const contactNameQuery = createSafeRegexQuery('contact_name', filter.contact_name, 100);
    if (contactNameQuery) query.contact_name = contactNameQuery;
  }
  if (filter.address) {
    const addressQuery = createSafeRegexQuery('address', filter.address, 200);
    if (addressQuery) query.address = addressQuery;
  }
  if (filter.email) {
    const emailQuery = createSafeRegexQuery('email', filter.email, 100);
    if (emailQuery) query.email = emailQuery;
  }
  if (filter.phone) {
    const phoneQuery = createSafeRegexQuery('phone', filter.phone, 20);
    if (phoneQuery) query.phone = phoneQuery;
  }
  if (filter.comments) {
    const commentsQuery = createSafeRegexQuery('comments', filter.comments, 500);
    if (commentsQuery) query.comments = commentsQuery;
  }

  const qs = Company.find(query);

  if (req.query.for === 'select') {
    qs.select('_id name');
  } else {
    qs.select(default_select).populate();
  }

  if (req.query.page && req.query.perPage) {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.perPage);
    qs.skip(limit * (page - 1))
      .limit(limit)
      .sort(sort);
  }

  const companies = await qs.exec();
  //console.log(companies)
  res
    .status(StatusCodes.OK)
    .json({ companies, total: await Company.countDocuments(query) });
};

const getById = async (req, res) => {
  const companyId = req.params.companyId;
  const company = await findCompany(companyId);
  res.status(StatusCodes.OK).json(company);
};

const createCompany = async (req, res) => {
  const {
    name,
    address,
    comments,
    email,
    phone,
    contact_name,
    hasCarts,
    hasRobots,
    isAdvancedNavigation,
  } = req.body;

  const alreadyExists = await Company.findOne({ name });
  if (alreadyExists) {
    throw new CustomError.BadRequestError(
      'Company with this name already exists'
    );
  }
  req.body.__user = req.user.forAudit();
  const company = await Company.create(req.body);

  await Environment.create({
    name: 'Default',
    description: 'Default',
    company: company._id,
  });

  res.status(StatusCodes.CREATED).json(company);
};

const update = async (req, res) => {
  //console.log(req.body)
  const companyId = req.params.companyId;
  const {
    name,
    address,
    contact_name,
    phone,
    email,
    comments = '',
    chargeCost,
    taskCost,
    maintenanceAdjuster,
    taskProfit,
    hasCarts,
    hasRobots,
    isAdvancedNavigation,
  } = req.body;

  const company = await findCompany(companyId);

  if (name) company.name = name;
  if (address) company.address = address;
  if (contact_name) company.contact_name = contact_name;
  if (phone) company.phone = phone;
  if (email) company.email = email;
  company.comments = comments;
  if (chargeCost) company.costModule = { ...company.costModule, chargeCost };
  if (taskCost) company.costModule = { ...company.costModule, taskCost };
  if (maintenanceAdjuster)
    company.costModule = { ...company.costModule, maintenanceAdjuster };
  if (taskProfit) company.costModule = { ...company.costModule, taskProfit };
  if (typeof hasCarts === 'boolean') company.hasCarts = hasCarts;
  if (typeof hasRobots === 'boolean') company.hasRobots = hasRobots;
  if (typeof isAdvancedNavigation === 'boolean')
    company.isAdvancedNavigation = isAdvancedNavigation;
  if (chargeCost || taskCost || maintenanceAdjuster || taskProfit)
    company.markModified('costModule');

  company.__user = req.user.forAudit();
  await company.save();
  res.status(StatusCodes.OK).json(company);
};

const uploadDetectionModel = async (req, res) => {
  //  console.log(req.params, req.query)
  const { companyId } = req.params;
  const company = await findCompany(companyId);

  company.__user = req.user.forAudit();
  await company.uploadDetectionModel(req);
  res.status(StatusCodes.OK).json(company);
};

const downloadDetectionModel = async (req, res) => {
  const { companyId } = req.params;
  const company = await findCompany(companyId);
  await company.downloadDetectionModel(res);
};

const uploadLogo = async (req, res) => {
  //  console.log(req.params, req.query)
  const { companyId } = req.params;
  const company = await findCompany(companyId);

  company.__user = req.user.forAudit();
  await company.uploadLogo(req);
  res.status(StatusCodes.OK).json(company);
};

const downloadLogo = async (req, res) => {
  const { companyId } = req.params;
  const company = await findCompany(companyId);
  await company.downloadLogo(res);
};

const getWorkspaces = async (req, res) => {
  const { companyId } = req.params;
  const company = await findCompany(companyId);

  await company.getWorkspaces(res);
};

const getObjects = async (req, res) => {
  const { companyId } = req.params;
  const company = await findCompany(companyId);

  await company.getObjects(res);
};

module.exports = {
  getAllCompanies,
  createCompany,
  getById,
  update,
  uploadDetectionModel,
  downloadDetectionModel,
  uploadLogo,
  downloadLogo,
  getWorkspaces,
  getObjects,
};
