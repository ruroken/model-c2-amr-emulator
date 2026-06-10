// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');

const RobotReassignmentSchema = new mongoose.Schema({
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot',
    required: true,
  },
  fromCompany: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    default: null,
  },
  toCompany: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    default: null,
  },
  username: {
    type: String,
    default: null,
  },
  date: {
    type: Date,
    default: Date.now,
    required: true,
  },
});

RobotReassignmentSchema.index({ date: -1, robot: 1 });
RobotReassignmentSchema.index({ fromCompany: 1, toCompany: 1, date: -1 });

module.exports = mongoose.model('RobotReassignment', RobotReassignmentSchema);
