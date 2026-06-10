// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const CustomError = require('../errors');
const {Role} = require('./roles');

const chechPermissions = (requestUser, resourceUserId) => {
  // console.log(requestUser);
  // console.log(resourceUserId);
  // console.log(typeof resourceUserId);
  if (requestUser.role === Role.Admin) return;
  if (requestUser.userId === resourceUserId.toString()) return;
  throw new CustomError.UnauthorizedError(
    'Not authorized to access this route'
  );
};

module.exports = chechPermissions;
