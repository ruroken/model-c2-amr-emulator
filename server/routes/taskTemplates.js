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
  getAllTaskTemplates,
  createTaskTemplate,
  deleteTaskTemplate,
  getById,
  update,
} = require('../controllers/taskTemplates');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router
  .route('/')
  .post(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.create),
    ],
    createTaskTemplate
  )
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllTaskTemplates
  );

router
  .route('/:taskTemplateId')
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getById
  )
  .delete(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.delete),
    ],
    deleteTaskTemplate
  )
  .patch(
    [
      authenticateUser,
      canAccessCompany,
      checkPermission(CRUD_OPERATIONS.update),
    ],
    update
  );

module.exports = router;
