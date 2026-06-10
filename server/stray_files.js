// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const logger = require('./logger');

logger.info('Report stray files in Database');

const connectDB = require('./db/connect');
require('dotenv-flow').config();

const Snapshot = require('./models/Snapshot');
const Company = require('./models/Company');
const Robot = require('./models/Robot');
const Environment = require('./models/Environment');

const { getGridFSBucket } = require('./db/gridfs-service');

const modelMap = {
  Snapshot: Snapshot,
  Company: Company,
  Robot: Robot,
  Environment: Environment,
};

const start = async () => {
  try {
    const mongoURI = `${process.env.MONGO_URI}/${process.env.MONGO_DB_NAME}`;

    const db = await connectDB(mongoURI);

    for await (const file of getGridFSBucket().find()) {
      if (!file.metadata) {
        if (file.filename === 'rtabmap.db') {
          const doc = await Environment.findOne({ mapFile: file._id });
          if (!doc)
            logger.error(
              `File: ${file._id} ${file.filename} is not referenced by Environment.mapFile`
            );
        } else if (file.filename === 'rtabmap.png') {
          const doc = await Environment.findOne({ mapImage: file._id });
          if (!doc)
            logger.error(
              `File: ${file._id} ${file.filename} is not referenced by Environment.mapImage`
            );
        } else
          logger.error(
            `File: ${file._id} ${file.filename} doesn't have metadata`
          );
      } else if (!file.metadata.ref) {
        logger.error(
          `File: ${file._id} ${file.filename} doesn't have metadata back reference`
        );
      } else if (!file.metadata.ref.model || !file.metadata.ref.path) {
        logger.error(
          `File: ${file._id} ${
            file.filename
          } has invalid back reference: ${JSON.stringify(file.metadata.ref)}`
        );
      } else {
        const model = modelMap[file.metadata.ref.model];
        if (!model)
          logger.error(
            `File: ${file._id} ${file.filename} has unknown model: ${file.metadata.ref.model}`
          );
        else {
          const field = file.metadata.ref.path;
          const doc = await model.findOne({ [field]: file._id });
          if (!doc)
            logger.error(
              `File: ${file._id} ${file.filename} is not referenced by ${file.metadata.ref.model}.${field}`
            );
        }
      }
    }

    let chunksCount = 0;
    const strayChunks = [];
    const chunks = db.connection.collection('mapfiles.chunks');

    for await (const chunk of chunks.find()) {
      chunksCount += 1;
      const cursor = getGridFSBucket().find({ _id: chunk.files_id });
      const fileCount = await cursor.count();
      if (fileCount == 0) strayChunks.push(chunk._id);
    }
    console.log(
      'Total chunks: ',
      chunksCount,
      'Stray chunks: ',
      strayChunks.length
    );

    if (strayChunks.length > 0) {
      console.log('Deleting stray chunks...');
      const dels = strayChunks.map((chunkId) =>
        chunks.deleteOne({ _id: chunkId })
      );
      await Promise.all(dels);
    }

    console.log('All Done!');
    process.exit(0);
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
};

start();
