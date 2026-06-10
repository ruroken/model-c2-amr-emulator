// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
} = require('../middleware/authentication');

const {
  getTaskReports,
  getServiceReports,
  getProductivityReports,
  getChargingReports,
  getMovementReports,
  getAccountingReport,
} = require('../controllers/reports');
const { Role } = require('../utils');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/task')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getTaskReports
  );

router
  .route('/service')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin, checkPermission(CRUD_OPERATIONS.read)),
    ],
    getServiceReports
  );

router
  .route('/productivity')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getProductivityReports
  );

router
  .route('/charging')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getChargingReports
  );

router
  .route('/movement')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getMovementReports
  );

router
  .route('/accounting')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAccountingReport
  );

module.exports = router;
