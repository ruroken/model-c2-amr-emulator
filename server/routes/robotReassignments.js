// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const { Role } = require('../utils');
const {
  authenticateUser,
  authorizePermissions,
} = require('../middleware/authentication');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');
const {
  getRobotReassignments,
} = require('../controllers/robotReassignments');

router.route('/').get(
  [
    authenticateUser,
    authorizePermissions(Role.Admin),
    checkPermission(CRUD_OPERATIONS.read),
  ],
  getRobotReassignments
);

module.exports = router;
