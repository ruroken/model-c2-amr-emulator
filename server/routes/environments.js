// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
  canAccessCompany,
} = require('../middleware/authentication');

const {
  getAllEnvironments,
  createEnvironment,
  uploadMap,
  downloadMap,
  getById,
  update,
  getMapWithObjects,
} = require('../controllers/environments');

const { getAllRobots } = require('../controllers/robots');

const {
  createWorkspace,
  getAllWorkspaces,
} = require('../controllers/workspaces');
const {
  createStation,
  getAllStations,
} = require('../controllers/chargingStations');
const { getMovementChunks } = require('../controllers/movement');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .post(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createEnvironment
  )
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllEnvironments
  );

router
  .route('/:envId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getById
  )
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    update
  );

router
  .route('/:envId/workspaces')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllWorkspaces
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createWorkspace
  );

router
  .route('/:envId/robots')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllRobots
  );

router
  .route('/:envId/chargingStation')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllStations
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createStation
  );

// router
//   .route('/:envId/mapfile')
//   .get(
//     [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
//     downloadMap
//   )
//   .patch(
//     [
//       authenticateUser,
//       canAccessCompany,
//       checkPermission(CRUD_OPERATIONS.update),
//     ],
//     uploadMap
//   );

router
  .route('/:envId/movementChunk')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMovementChunks
  );

router
  .route('/:envId/mapData')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMapWithObjects
  );

module.exports = router;
