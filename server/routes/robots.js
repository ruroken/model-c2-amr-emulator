// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
  authenticateRobot,
  canAccessCompany,
} = require('../middleware/authentication');
const { CRUD_OPERATIONS } = require('../types/userPermissions');
const checkPermission = require('../middleware/check-permission');

const { Role } = require('../utils');

const {
  getAllRobots,
  createRobot,
  updateStatus,
  checkAuthToken,
  getAuthToken,
  downloadMapFile,
  downloadMapFiles,
  uploadEnvMapFile,
  update,
  getById,
  envInfo,
  downloadDetectionModel,
  takeNextTask,
  uploadCameraSnapshot,
  getHistory,
  downloadImage,
  uploadImage,
  getTasksPoints,
  getTimeAllocation,
  // downloadMap,
  // uploadMap,
  waypoints,
  getRoutes,
  updatePortal,
  updateRoutes,
  updateWaypoint,
  deleteWaypoint,
  deleteRoute,
  getGeneratedVoice,
  generateAndGetVoice,
  updateWaypoints,
  getKeepOutZones,
  updateKeepOutZones,
  downloadRouteData,
  checkSoftwareUpdate,
  getRobotInfo,
  navigateRobot,
  cancelRobotNavigation,
  startRobotRoute,
  getMapWithObjects,
  getAllRobotMaps,
  getRobotMapZones,
  updateRobotMapZones,
  copyRoutes,
  copyRobotMapZones
  //  cancelRobotRoute
} = require('../controllers/robots');

const {
  getAllTasks,
  getTasksDashPoints,
  getTasksWeeklyStats,
} = require('../controllers/tasks');
const { getAllTaskTemplates } = require('../controllers/taskTemplates');
const {
  getChargingEvents,
  getChargingEventDashboard,
  getChargingEventBatteryDashboard,
} = require('../controllers/chargingEvents');
const {
  getMovementChunks,
  getChunkPositions,
  getDistanceDash,
} = require('../controllers/movement');
const { getProfit } = require('../controllers/costModule');

router.route('/updateStatus').patch([authenticateRobot], updateStatus);
router.route('/updateWaypoints').patch([authenticateRobot], updateWaypoints);

router.route('/envInfo').get([authenticateRobot], envInfo);
router.route('/routes').get([authenticateRobot], downloadRouteData);

router.route('/mapfile').get([authenticateRobot], downloadMapFiles);
router.route('/mapfile/:id').get([authenticateRobot], downloadMapFile);
router.route('/mapfile').patch([authenticateRobot], uploadEnvMapFile);
router
  .route('/detectionModel')
  .get([authenticateRobot], downloadDetectionModel);
router.route('/takeNextTask').get([authenticateRobot], takeNextTask);
router.route('/snapshot').patch([authenticateRobot], uploadCameraSnapshot);
router
  .route('/checkSoftwareUpdate')
  .get([authenticateRobot], checkSoftwareUpdate);

router.route('/:id/checkAuthToken').get(checkAuthToken);
router
  .route('/:id/genAuthToken')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAuthToken
  );

router
  .route('/:robotId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getById
  )
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    update
  );

router
  .route('/portal/:robotId')
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.User),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updatePortal
  );

router
  .route('/:robotId/info')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getRobotInfo
  );

router
  .route('/:robotId/navigate/:waypoint')
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    navigateRobot
  );

router
  .route('/:robotId/cancelNavigate')
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    cancelRobotNavigation
  );

router
  .route('/:robotId/startRoute/:routeName')
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    startRobotRoute
  );

// router
//   .route('/:robotId/cancelRoute')
//   .post([authenticateUser, canAccessCompany], cancelRobotRoute)

router
  .route('/:robotId/tasks/:status')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTasks
  );

router
  .route('/:robotId/tasks')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTasks
  );

router
  .route('/:robotId/history')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getHistory
  );

router
  .route('/:robotId/image')
  .get([authenticateUser, checkPermission(CRUD_OPERATIONS.read)], downloadImage)
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    uploadImage
  );

// router
//   .route('/:robotId/map')
//   .get([authenticateUser], downloadMap)
//   .patch([authenticateUser, authenticateRobot], uploadMap);

router
  .route('/:robotId/tasksPoints')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTasksPoints
  );

router
  .route('/:robotId/tasksDashPoints')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTasksDashPoints
  );

router
  .route('/:robotId/tasksWeeklyStats')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTasksWeeklyStats
  );

router
  .route('/')
  .post(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createRobot
  )
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllRobots
  );

router
  .route('/:robotId/taskTemplates')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTaskTemplates
  );

router
  .route('/:robotId/chargingEvents')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEvents
  );

router
  .route('/:robotId/chargingEventsDash')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEventDashboard
  );

router
  .route('/:robotId/movementChunk')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMovementChunks
  );

router
  .route('/:robotId/positions')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChunkPositions
  );

router
  .route('/:robotId/distanceDash')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getDistanceDash
  );

router
  .route('/:robotId/maps')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllRobotMaps
  );

router
  .route('/:robotId/mapData/:mapId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMapWithObjects
  );

router
  .route('/:robotId/timeAllocation')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTimeAllocation
  );

router
  .route('/:robotId/profit')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getProfit
  );

router
  .route('/:robotId/chargingEventBatteryDash')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEventBatteryDashboard
  );

router
  .route('/:robotId/:mapId/zones')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getRobotMapZones
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateRobotMapZones
  );

router
  .route('/:robotId/:originUUID/copyzonesfrom/:sourceRobotId')
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    copyRobotMapZones
  );

router
  .route('/:robotId/:originUUID/copyroutesfrom/:sourceRobotId')
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    copyRoutes
  );

// router
//   .route('/:robotId/waypoints')
//   .get(
//     [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
//     waypoints
//   );

router
  .route('/:robotId/routes')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getRoutes
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateRoutes
  );

router
  .route('/:robotId/routes/waypoints/voice')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    generateAndGetVoice
  );

router
  .route('/:robotId/routes/:routeId')
  .delete(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.delete),
    ],
    deleteRoute
  );

router
  .route('/:robotId/routes/:routeId/waypoints/:waypointId')
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateWaypoint
  )
  .delete(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.delete),
    ],
    deleteWaypoint
  );

router
  .route('/:robotId/routes/:routeId/waypoints/:waypointId/voice')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getGeneratedVoice
  );

module.exports = router;
