// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const { TaskStatus, TaskPriority } = require('..//utils/tasks')
const { Role } = require('..//utils/roles')
const { RobotMode } = require('..//utils/robotMode')
const { StatusCodes } = require('http-status-codes');


const metadata = async (req, res) => {
  const metadata = {
    'TaskStatus': TaskStatus,
    'TaskPriority': TaskPriority,
    'Role': Role,
    'RobotMode': RobotMode
  }
  res.status(StatusCodes.OK).json({ metadata });
}

module.exports = {
  metadata,
};
