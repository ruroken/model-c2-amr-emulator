// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const { RobotType } = require('../utils/robotType');
var diffHistory = require('../db/audit-trail').plugin;

const RobotModelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide name'],
      unique: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide description'],
    },
    version: {
      type: String,
    },
    modelStartDate: {
      type: Date,
    },
    modelEndDate: {
      type: Date,
    },
    type: {
      type: String,
      enum: RobotType.All,
      required: [true, 'Please provide type'],
    },
    comments: {
      type: String,
    },
  },
  { timestamps: true }
);

RobotModelSchema.methods.toJSON = function () {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
};

RobotModelSchema.plugin(diffHistory, { omit: ['updatedAt', '__v'] });

module.exports = mongoose.model('RobotModel', RobotModelSchema);
