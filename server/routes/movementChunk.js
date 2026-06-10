// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const { Role } = require('../utils');
const {
  authenticateUser,
  authorizePermissions,
  canAccessCompany,
} = require('../middleware/authentication');
const {
  getMovementChunks,
  getMovementChunkById,
  getChunkPositions,
  getDistanceDash,
} = require('../controllers/movement');
const { getMapWithObjects } = require('../controllers/environments');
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
    getMovementChunks
  );

router
  .route('/:movementChunkId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMovementChunkById
  );

router
  .route('/:movementChunkId/positions')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChunkPositions
  );

router
  .route('/distanceDash')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getDistanceDash
  );

router
  .route('/:movementId/mapData')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMapWithObjects
  );

module.exports = router;
