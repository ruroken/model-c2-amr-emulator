// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();

const {
  authenticateUser,
  canAccessCompany,
  authorizePermissions,
} = require('../middleware/authentication');

const {
  getAllSnapshots,
  getSnapshotImage,
} = require('../controllers/snapshot');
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
    getAllSnapshots
  );

router
  .route('/:snapshotId/image')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getSnapshotImage
  );

module.exports = router;
