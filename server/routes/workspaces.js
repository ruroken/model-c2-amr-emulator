// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
  canAccessCompany,
} = require('../middleware/authentication');

const {
  getAllWorkspaces,
  createWorkspace,
  getById,
  update,
} = require('../controllers/workspaces');
const { getMapWithObjects } = require('../controllers/environments');
const { getAllTasks } = require('../controllers/tasks');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .post(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createWorkspace
  )
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllWorkspaces
  );

router
  .route('/:wsId')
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
  .route('/:wsId/mapData')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMapWithObjects
  );

router
  .route('/:wsId/tasks')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTasks
  );

module.exports = router;
