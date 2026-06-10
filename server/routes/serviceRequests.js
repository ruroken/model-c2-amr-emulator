// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();

const {
  getAllServiceRequests,
  createServiceRequestsLocal,
  updateServiceRequests,
  deleteServiceRequests,
} = require('../controllers/serviceRequests');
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
    getAllServiceRequests
  )
  .post(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createServiceRequestsLocal
  );

router
  .route('/:requestId')
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateServiceRequests
  )
  .delete(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.delete),
    ],
    deleteServiceRequests
  );

module.exports = router;
