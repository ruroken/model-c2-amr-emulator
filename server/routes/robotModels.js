// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
  authorizeForSelectOrPermissions,
} = require('../middleware/authentication');

const { Role } = require('../utils');

const {
  getAllRobotTypes,
  createRobotType,
  getById,
  update,
} = require('../controllers/robotModels');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .post(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createRobotType
  )
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllRobotTypes
  );

router
  .route('/:id')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getById
  )
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    update
  );

module.exports = router;
