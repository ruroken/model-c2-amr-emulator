// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');

const MovementChunkSchema = new mongoose.Schema({
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot',
    required: [true],
  },
  environment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Environment',
    required: [true],
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true],
  },
  startDate: {
    type: Date,
    required: [true],
  },
  endDate: {
    type: Date,
    required: [true],
  },
  dist: {
    type: Number,
    required: [true],
  },
  movementTo: {
    type: String,
  },
  elapsedTime: {
    type: String,
  },
  avgSpeed: {
    type: Number,
  },
  status: {
    type: String,
  },
  details: {
    type: String,
  },
  positions: {
    type: [{ _id: false, x: Number, y: Number, dist: Number, date: Date }],
  },
});

MovementChunkSchema.index(
  {
    robot: 1,
    environment: 1,
    startDate: -1,
    company: 1,
  },
  { unique: false }
);

const MIN_DIST = 0.1; // meters
const CHUNK_DURATION = 5; // minutes

MovementChunkSchema.statics.addPosition = async function (
  robot,
  pos,
  timeStamp
) {
  if (!robot.environment) {
    console.error(`Robot '${robot.serialNumber}' doesn't have environment`);
    return;
  }
  if (!robot.company) {
    console.error(`Robot '${robot.serialNumber}' doesn't have company`);
    return;
  }

  let chunk = await this.findOne({
    robot: robot._id,
    environment: robot.environment._id,
  }).sort('-startDate');
  if (!chunk)
    chunk = new this({
      robot: robot._id,
      environment: robot.environment._id,
      company: robot.company._id,
      dist: 0,
      startDate: timeStamp,
      endDate: timeStamp,
    });

  const last_pos = chunk.positions[chunk.positions.length - 1];
  if ((last_pos?.timeStamp || chunk.startDate) > timeStamp) {
    console.error(
      `Robot '${robot.serialNumber}' position reported in the past`
    );
    return;
  }

  let dist = 0;
  if (last_pos) {
    dist = Math.sqrt(
      (last_pos.x - pos.x) * (last_pos.x - pos.x) +
        (last_pos.y - pos.y) * (last_pos.y - pos.y)
    );
    if (dist < MIN_DIST) return;
  }

  if ((timeStamp - chunk.startDate) / 60000 > CHUNK_DURATION)
    chunk = new this({
      robot: robot._id,
      environment: robot.environment._id,
      company: robot.company._id,
      dist: 0,
      startDate: timeStamp,
      endDate: timeStamp,
    });

  chunk.dist += dist;
  chunk.endDate = timeStamp;
  chunk.positions.push({ date: timeStamp, x: pos.x, y: pos.y, dist: dist });

  await chunk.save();
};

const populateArray = [
  { path: 'robot', select: '_id serialNumber' },
  { path: 'environment', select: '_id name mapDescr' },
  { path: 'company', select: '_id name' },
];

MovementChunkSchema.statics.populateArray = function () {
  return populateArray;
};

module.exports = mongoose.model('MovementChunk', MovementChunkSchema);
