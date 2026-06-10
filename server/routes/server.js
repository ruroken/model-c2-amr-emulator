// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const express = require('express');
const router = express.Router();
const { authenticateUser } = require('../middleware/authentication');

const { metadata } = require('../controllers/server');
const checkPermission = require('../middleware/check-permission');
const { CRUD_OPERATIONS } = require('../types/userPermissions');

router.get('/', (req, res) => res.send('Quasi Cloud Connect API (version 1)'));

router
  .route('/metadata')
  .get([authenticateUser, checkPermission(CRUD_OPERATIONS.read)], metadata);

module.exports = router;
