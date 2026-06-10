// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const express = require('express');
const router = express.Router();

const { login, logout, refreshToken, forgotPassword, resetPassword } = require('../controllers/auth');

router.post('/login', login);
router.get('/logout', logout);
router.get('/refresh-token', refreshToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword)


module.exports = router;
