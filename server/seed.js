// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const logger = require('./logger');

logger.info('seed Database');

const connectDB = require('./db/connect');
require('dotenv-flow').config();
const { seedDatabase } = require('./seeds');

const start = async () => {
  try {
    const mongoURI = `${process.env.MONGO_URI}/${process.env.MONGO_DB_NAME}`;

    await connectDB(mongoURI);
    await seedDatabase(true);
    console.log('All Done!');
    process.exit(0);
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
};

start();
