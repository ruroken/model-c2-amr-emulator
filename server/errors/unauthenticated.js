// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const { StatusCodes } = require('http-status-codes');
const CustomAPIError = require('./custom-api');
const logger = require("../logger");

class UnauthenticatedError extends CustomAPIError {
  constructor(message) {
    super(message);
    this.statusCode = StatusCodes.UNAUTHORIZED;
    logger.error({message, statusCode: this.statusCode, color: 'red'});
  }
}

module.exports = UnauthenticatedError;
