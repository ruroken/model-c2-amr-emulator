// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();

const {
  getAllServiceSchedule,
  createServiceSchedule,
  getAllServiceScheduleTypes,
  deleteServiceSchedule,
  updateServiceSchedule,
  getByIdServiceSchedule,
} = require('../controllers/serviceSchedule');
const {
  authenticateUser,
  authorizePermissions,
} = require('../middleware/authentication');
const { Role } = require('../utils');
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
    createServiceSchedule
  );

router
  .route('/list')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllServiceSchedule
  );

router
  .route('/types')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllServiceScheduleTypes
  );

router
  .route('/:id')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getByIdServiceSchedule
  )
  .delete(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.delete),
    ],
    deleteServiceSchedule
  )
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateServiceSchedule
  );

module.exports = router;
