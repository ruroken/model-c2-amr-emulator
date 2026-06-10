// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const { getAllHistory } = require('../controllers/history');
const {
  authenticateUser,
  authorizePermissions,
} = require('../middleware/authentication');
const { Role } = require('../utils');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllHistory
  );

module.exports = router;
