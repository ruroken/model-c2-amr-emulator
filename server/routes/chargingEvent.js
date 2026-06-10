// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  canAccessCompany,
} = require('../middleware/authentication');
const { getChargingEventById } = require('../controllers/chargingEvents');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/:id')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEventById
  );

module.exports = router;
