// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
} = require('../middleware/authentication');

const {
  getSystemSettings,
  updateSystemSettings,
  getSystemSettingsOptions,
} = require('../controllers/systemSettings');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .get(
    [authenticateUser, checkPermission(CRUD_OPERATIONS.read)],
    getSystemSettings
  )
  .patch(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateSystemSettings
  );

router
  .route('/options')
  .get(
    [authenticateUser, checkPermission(CRUD_OPERATIONS.read)],
    getSystemSettingsOptions
  );

module.exports = router;
