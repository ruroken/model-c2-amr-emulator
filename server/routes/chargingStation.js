// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  canAccessCompany,
  authorizePermissions,
} = require('../middleware/authentication');
const {
  getStationById,
  updateStation,
  getAllStations,
  createStation,
} = require('../controllers/chargingStations');
const {
  getChargingEvents,
  createChargingEvent,
} = require('../controllers/chargingEvents');
const { getMapWithObjects } = require('../controllers/environments');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/:chargingStationId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getStationById
  )
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateStation
  );

router
  .route('/:chargingStationId/chargingEvents')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEvents
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createChargingEvent
  );

router
  .route('/')
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllStations
  )
  .post(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createStation
  );

router
  .route('/chargingEvents/all')
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getChargingEvents
  );

router
  .route('/:chargingStationId/mapData')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMapWithObjects
  );

module.exports = router;
