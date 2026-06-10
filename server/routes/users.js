// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();
const {authenticateUser, authorizePermissions, authorizeMeOrPermissions, canAccessCompany} = require('../middleware/authentication');

const {
  getById,
  getAllUsers,
  createUser,
  updatePassword,
  updateUser,
  updatePasswordAdmin,
  updateUserAdmin,
  deleteUser,
  activateUser,
  getSettings,
  updateSettings,
  updateNotificationSettings,
//  getSingleUser,
//  showCurrentUser,
} = require('../controllers/users');
const {getAllHistory} = require("../controllers/history");

router.route('/').
  post([authenticateUser, authorizePermissions('admin')], createUser).
  get([authenticateUser, authorizePermissions('admin')], getAllUsers);

router.route('/updatePassword').patch(authenticateUser, updatePassword);
router.route('/:id/updatePassword').patch([authenticateUser, authorizePermissions('admin')], updatePasswordAdmin);
router.route('/update').patch(authenticateUser, updateUser);
router.route('/:id').
  get([authenticateUser, authorizeMeOrPermissions('admin')], getById).
  patch([authenticateUser, authorizePermissions('admin')], updateUserAdmin)
  .delete([authenticateUser, authorizePermissions('admin')], deleteUser);

router.patch('/:id/activate', [authenticateUser, authorizePermissions('admin')], activateUser);
router.route('/:id/settings').
  get([authenticateUser], getSettings).
  patch([authenticateUser], updateSettings);

router.route('/:id/settings/notification').
  patch([authenticateUser, authorizeMeOrPermissions('admin')], updateNotificationSettings);

router.route('/:userId/history').
  get([authenticateUser, canAccessCompany], getAllHistory);

module.exports = router;
