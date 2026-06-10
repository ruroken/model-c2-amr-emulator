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
  getAllTaskTypes,
  createTaskType,
  getById,
  update,
} = require('../controllers/taskTypes');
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
    createTaskType
  )
  .get(
    [
      authenticateUser,
      authorizeForSelectOrPermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllTaskTypes
  );

router
  .route('/:ttypeId')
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
