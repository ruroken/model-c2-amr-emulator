// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const { StatusCodes } = require('http-status-codes');
const logger = require('../logger');

const getAllLogs = async (req, res) => {
  let { limit = 10, offset = 0, sort = 'desc' } = req.query;

  const options = {
    limit: Infinity,
    start: 0,
    order: sort,
  };

  logger.query(options, function (err, results) {
    if (err) {
      logger.error({ message: 'Logger error', statusCode: 500 });
      throw err;
    }

    limit = Number(limit);
    offset = Number(offset);

    let allData = [];

    if (results?.file?.results) allData = results?.file?.results;
    else if (results?.file) allData = results?.file;
    else allData = results;

    const count = allData?.length || 0;
    const currentData = allData.slice(offset, offset + limit);

    res
      .status(StatusCodes.OK)
      .json({ data: currentData, limit, offset, count });
  });
};

module.exports = {
  getAllLogs,
};
