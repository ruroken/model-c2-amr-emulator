// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const logger = require("../logger");

const requestHandler = (req, res, next) => {
  const {url, method} = req;

  if(method === 'GET') {
    logger.info(`${method} - ${url} ${201}`)
  } else {
    logger.info(`${method} - ${url} ${200}`)
  }

  next();
}

module.exports = requestHandler;
