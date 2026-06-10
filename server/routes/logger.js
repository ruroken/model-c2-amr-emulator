// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
} = require('../middleware/authentication');

const { getAllLogs } = require('../controllers/logger');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllLogs
  );

module.exports = router;
