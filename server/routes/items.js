// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const {
  authenticateUser,
  authorizePermissions,
  canAccessCompany,
} = require('../middleware/authentication');

const {
  getAllItems,
  createItem,
  getById,
  update,
} = require('../controllers/items');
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
    createItem
  )
  .get(
    [authenticateUser, canAccessCompany, checkPermission(CRUD_OPERATIONS.read)],
    getAllItems
  );

router
  .route('/:itemId')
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

module.exports = router;
