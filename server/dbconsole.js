// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.
const logger = require('./logger');

logger.info('dbconsole');

const connectDB = require('./db/connect');
require('dotenv-flow').config();

const Company = require('./models/Company');
const Environment = require('./models/Environment');
const User = require('./models/User');
const RobotModel = require('./models/RobotModel');
const Robot = require('./models/Robot');
const Workspace = require('./models/Workspace');
const Item = require('./models/Item');
const Task = require('./models/Task');
const TaskTemplate = require('./models/TaskTemplate');
const TaskType = require('./models/TaskType');
const SystemSettings = require('./models/SystemSettings');
const ServiceSchedule = require('./models/ServiceSchedule');
const LowLevelAudit = require('./models/LowLevelAudit');
const HighLevelAudit = require('./models/HighLevelAudit');
const Snapshot = require('./models/Snapshot');
const { TaskStatus, TaskPriority } = require('./utils/tasks');
const { Role } = require('./utils/roles');
const { runUntar, copyFileToDb, copyDbToFile } = require("./utils")

const start = async () => {
  try {
    const mongoURI = `${process.env.MONGO_URI}/${process.env.MONGO_DB_NAME}`;

    await connectDB(mongoURI);
  } catch (error) {
    logger.error({message: error, color: 'red'});
    process.exit(1);
  }
};

start();
