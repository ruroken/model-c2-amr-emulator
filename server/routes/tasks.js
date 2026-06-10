// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const { Role } = require('../utils');

const {
  authenticateUser,
  authorizePermissions,
  canAccessCompany,
} = require('../middleware/authentication');

const {
  getAllTasks,
  createTask,
  getById,
  update,
  getHistory,
} = require('../controllers/tasks');
const { getAllSnapshots } = require('../controllers/snapshot');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createTask
  )
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTasks
  );

router
  .route('/:taskId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getById
  )
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    update
  );

router
  .route('/:taskId/history')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getHistory
  );

router
  .route('/:taskId/snapshots')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllSnapshots
  );

module.exports = router;
