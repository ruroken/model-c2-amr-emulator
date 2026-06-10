// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const validator = require('validator');
const CustomError = require('../errors');
const Environment = require('./Environment');
const Workspaces = require('./Workspace');
const Robots = require('./Robot');
const ChargingStation = require('./ChargingStation');
const MovementChunks = require('./MovementChunk');
const Tasks = require('./Task');
const TaskTemplates = require('./TaskTemplate');
// const Users = require('./User');
const { getCompanyObjectsCount } = require('../utils/index');
var diffHistory = require('../db/audit-trail').plugin;

const {
  getGridFSFiles,
  createGridFSReadStream,
  createGridFSWriteStream,
  deleteGridFSFile,
} = require('../db/gridfs-service');

const { StatusCodes } = require('http-status-codes');

const CompanySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide name'],
      unique: true,
      maxlength: 50,
      minlength: 3,
    },
    address: {
      type: String,
    },
    hasCarts: {
      type: Boolean,
      default: false,
    },
    hasRobots: {
      type: Boolean,
      default: false,
    },
    isAdvancedNavigation: {
      type: Boolean,
      default: false,
    },
    comments: {
      type: String,
    },
    email: {
      type: String,
      required: [true, 'Please provide email'],
      validate: {
        validator: validator.isEmail,
        message: 'Please provide valid email',
      },
    },
    phone: {
      type: String,
      /*validate: {
        validator: validator.isMobilePhone,
        message: 'Please provide valid phone number',
      },*/
    },
    contact_name: {
      type: String,
      required: [true, 'Please provide contact name'],
    },
    detectionModelFile: {
      type: mongoose.Schema.Types.ObjectId,
    },
    detectionModelVersion: Number,
    logoFile: {
      type: mongoose.Schema.Types.ObjectId,
    },
    costModule: {
      chargeCost: { type: Number, default: 0 },
      maintenanceAdjuster: { type: Number, default: 0 },
      taskCost: { type: Number, default: 0 },
      taskProfit: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

CompanySchema.methods.toJSON = function () {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
};

CompanySchema.methods.uploadDetectionModel = async function (req) {
  let stream = await createGridFSWriteStream(req, {
    ref: { model: 'Company', path: 'detectionModelFile' },
  });
  //console.log(stream.id);
  if (this.detectionModelFile) {
    try {
      await deleteGridFSFile(this.detectionModelFile);
    } catch (e) {}
  }
  this.detectionModelFile = stream.id;
  const mv = this.detectionModelVersion || 0;
  this.detectionModelVersion = mv + 1;
  //  console.log(this)
  await this.save();
};

CompanySchema.methods.downloadDetectionModel = async function (res) {
  if (!this.detectionModelFile) {
    throw new CustomError.NotFoundError(
      `Detection Model for company ${this.name} not found`
    );
  }
  const image = await getGridFSFiles(this.detectionModelFile);
  if (!image) {
    throw new CustomError.NotFoundError(
      `Detection Model for company ${this.name} not found`
    );
  }
  const contentType = image.metadata?.contentType || image.contentType;
  if (contentType) res.setHeader('content-type', contentType);
  res.setHeader('Content-Length', image.length);
  const readStream = await createGridFSReadStream(this.detectionModelFile);
  readStream.pipe(res);
};

CompanySchema.methods.uploadLogo = async function (req) {
  let stream = await createGridFSWriteStream(req, {
    ref: { model: 'Company', path: 'logoFile' },
  });
  // console.log(stream);
  // console.log(stream.id);
  if (this.logoFile) {
    try {
      await deleteGridFSFile(this.logoFile);
    } catch (e) {}
  }
  this.logoFile = stream.id;
  //  console.log(this)
  await this.save();
};

CompanySchema.methods.downloadLogo = async function (res) {
  if (!this.logoFile) {
    throw new CustomError.NotFoundError(
      `Logo for company ${this.name} not found`
    );
  }
  const image = await getGridFSFiles(this.logoFile);

  if (!image) {
    throw new CustomError.NotFoundError(
      `Logo for company ${this.name} not found`
    );
  }
  const contentType = image.metadata?.contentType || image.contentType;
  if (contentType) res.setHeader('content-type', contentType);
  res.setHeader('Content-Length', image.length);
  const readStream = await createGridFSReadStream(this.logoFile);
  readStream.pipe(res);
};

CompanySchema.methods.getObjects = async function (res) {
  const query = {};
  if (this._id) {
    query.company = this._id;
  }
  const envs = await Environment.find(query);

  const requests = [
    getCompanyObjectsCount(Robots, 'robots', query),
    getCompanyObjectsCount(Workspaces, 'workspaces', {
      environment: { $in: envs.map((env) => env._id) },
    }),
    getCompanyObjectsCount(ChargingStation, 'charging', {
      environment: { $in: envs.map((env) => env._id) },
    }),
    getCompanyObjectsCount(Tasks, 'tasks', query),
    getCompanyObjectsCount(TaskTemplates, 'taskTemplates', query),
    getCompanyObjectsCount(MovementChunks, 'movementChunks', query),
    // getCompanyObjectsCount(Reports, 'reports', query),
    // getCompanyObjectsCount(Audit, 'audit', query),
    // getCompanyObjects(Users, 'users', query)
  ];

  Promise.all(requests.map((req) => req())).then((data) => {
    const result = {};

    data.forEach((el) => Object.assign(result, el));
    const { robots, ...rest } = result;
    // environments: envs.length
    res.status(StatusCodes.OK).json({ robots, ...rest });
  });
};

CompanySchema.methods.getWorkspaces = async function (res) {
  const envQuery = {};
  if (this._id) {
    envQuery.company = this._id;
  }
  const envIds = await Environment.find(envQuery);

  const workspaces = await Workspaces.find({
    environment: { $in: envIds.map((env) => env._id) },
  }).populate(Workspaces.populateArray());
  res.status(StatusCodes.OK).json({ workspaces, total: workspaces.length });
};

CompanySchema.plugin(diffHistory, {
  omit: ['updatedAt', '__v', 'detectionModelFile'],
});
module.exports = mongoose.model('Company', CompanySchema);
