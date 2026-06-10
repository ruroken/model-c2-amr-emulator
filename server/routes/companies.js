// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
  canAccessCompany,
} = require('../middleware/authentication');

const {
  getAllCompanies,
  createCompany,
  getById,
  update,
  uploadDetectionModel,
  downloadDetectionModel,
  uploadLogo,
  downloadLogo,
  getWorkspaces,
  getObjects,
} = require('../controllers/companies');

const {
  createEnvironment,
  getAllEnvironments,
} = require('../controllers/environments');
const { getAllUsers } = require('../controllers/users');
const { getAllRobots, getTimeAllocation } = require('../controllers/robots');
const { getAllItems } = require('../controllers/items');
const {
  getAllTasks,
  createTask,
  getTasksDashPoints,
  getTasksWeeklyStats,
} = require('../controllers/tasks');
const {
  getAllTaskTemplates,
  createTaskTemplate,
} = require('../controllers/taskTemplates');
const { getAllHistory } = require('../controllers/history');
const {
  getChargingEvents,
  getChargingEventDashboard,
  getChargingEventBatteryDashboard,
} = require('../controllers/chargingEvents');
const { getAllServiceRequests } = require('../controllers/serviceRequests');
const { getAllStations } = require('../controllers/chargingStations');
const {
  getMovementChunks,
  getDistanceDash,
} = require('../controllers/movement');
const {
  getTaskReports,
  getServiceReports,
  getProductivityReports,
  getChargingReports,
  getMovementReports,
  getAccountingReport,
} = require('../controllers/reports');
const { getProfit } = require('../controllers/costModule');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/:companyId')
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
  .route('/')
  .post(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createCompany
  )
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getAllCompanies
  );

router
  .route('/:companyId/environments')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllEnvironments
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createEnvironment
  );

router
  .route('/:companyId/users')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllUsers
  );

router
  .route('/:companyId/robots')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllRobots
  );

router
  .route('/:companyId/items')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllItems
  );

router
  .route('/:companyId/tasks')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTasks
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createTask
  );

router
  .route('/:companyId/detectionModel')
  .get(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    downloadDetectionModel
  )
  .patch(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    uploadDetectionModel
  );

router
  .route('/:companyId/logo')
  .get([authenticateUser, checkPermission(CRUD_OPERATIONS.read)], downloadLogo)
  .patch(
    [
      authenticateUser,
      authorizePermissions('admin'),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    uploadLogo
  );

router
  .route('/:companyId/workspaces')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getWorkspaces
  );

router
  .route('/:companyId/objects')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getObjects
  );

router
  .route('/:companyId/tasksDashPoints')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTasksDashPoints
  );

router
  .route('/:companyId/tasksWeeklyStats')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTasksWeeklyStats
  );

router
  .route('/:companyId/taskTemplates')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTaskTemplates
  )
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createTaskTemplate
  );

router
  .route('/:companyId/allHistory')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllHistory
  );

router
  .route('/:companyId/chargingEvents')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEvents
  );

router
  .route('/:companyId/chargingEventsDash')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEventDashboard
  );

router
  .route('/:companyId/serviceRequests')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllServiceRequests
  );

router
  .route('/:companyId/chargingStations')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllStations
  );

router
  .route('/:companyId/movementChunk')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMovementChunks
  );

router
  .route('/:companyId/report/task')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTaskReports
  );

router
  .route('/:companyId/report/service')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getServiceReports
  );

router
  .route('/:companyId/report/productivity')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getProductivityReports
  );

router
  .route('/:companyId/report/charging')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingReports
  );

router
  .route('/:companyId/report/movement')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getMovementReports
  );

router
  .route('/:companyId/report/accounting')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAccountingReport
  );

router
  .route('/:companyId/distanceDash')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getDistanceDash
  );

router
  .route('/:companyId/timeAllocation')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getTimeAllocation
  );

router
  .route('/:companyId/profit')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getProfit
  );

router
  .route('/:companyId/chargingEventBatteryDash')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getChargingEventBatteryDashboard
  );

module.exports = router;
