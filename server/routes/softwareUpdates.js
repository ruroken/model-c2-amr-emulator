const express = require('express');
const router = express.Router();

const {
  getAllSoftwareUpdates,
  createSoftwareUpdate,
  updateSoftwareUpdates,
  deleteSoftwareUpdates,
  getSoftwareUpdateById,
} = require('../controllers/softwareUpdates');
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
    getAllSoftwareUpdates
  )
  .post(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createSoftwareUpdate
  );

router
  .route('/:id')
  .get(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.read),
    ],
    getSoftwareUpdateById
  )
  .patch(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.update),
    ],
    updateSoftwareUpdates
  )
  .delete(
    [
      authenticateUser,
      authorizePermissions(Role.Admin),
      checkPermission(CRUD_OPERATIONS.delete),
    ],
    deleteSoftwareUpdates
  );

module.exports = router;
