// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();

const {
  getAllAudits,
  createHighAudit,
} = require('../controllers/highLevelAudit');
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
    getAllAudits
  )
  .post(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createHighAudit
  );

module.exports = router;
