// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const logger = require("../logger");

class CustomAPIError extends Error {
  constructor(message) {
    super(message)
  }
}

module.exports = CustomAPIError
