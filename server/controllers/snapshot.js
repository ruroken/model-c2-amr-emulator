// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const Snapshot = require('../models/Snapshot');
const {StatusCodes} = require("http-status-codes");
const {createGridFSReadStream, getGridFSFiles} = require("../db/gridfs-service");

const getAllSnapshots = async (req, res) => {
  const { taskId, robotId } = req.params;
  const query = {};
  let sort = { 'date': -1 };
  let filter = {};
  if (req.query.sort) {
    try {
      sort = JSON.parse(req.query.sort);
    } catch (e) {
      console.error(`Incorrect sort parameter '${req.query.sort}'`)
    }
  }
  if (taskId) query.task = taskId;
  if (robotId) query.robot = robotId;
  if (req.query.filter) {
    try {
      filter = JSON.parse(req.query.filter);
    } catch(e) {
      console.error(`Incorrect filter parameter '${req.query.filter}'`)
    }
  }
  // Filter to query
  // Date filters
  const qs = Snapshot.find(query).sort(sort);

  if (req.query.page && req.query.perPage) {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.perPage);
    qs.skip(limit * (page -1)).limit(limit);
  }
  const snapshots = await qs.exec();
  res.status(StatusCodes.OK).json({ snapshots, total: await Snapshot.countDocuments(query) });
};

const getSnapshotImage = async (req, res) => {
  const { snapshotId } = req.params;
  const snapshot = await Snapshot.findById(snapshotId);
  const snapshotFile = await getGridFSFiles(snapshot.file);
  const snapshotImage = await createGridFSReadStream(snapshot.file);

  if (snapshotImage) {
    snapshotImage.on('data', data => {
      res.status(StatusCodes.OK).json({ data: Buffer.from(data).toString('base64'), type: snapshotFile.metadata?.contentType || snapshotFile.contentType });
    });
    snapshotImage.on('error', () => {
      res.status(StatusCodes.NOT_FOUND).json({msg: 'Snapshot image not found'});
    });
  } else {
    res.status(StatusCodes.NOT_FOUND).json({msg: 'Snapshot image not found'});
  }
};

module.exports = {
  getAllSnapshots,
  getSnapshotImage,
};
