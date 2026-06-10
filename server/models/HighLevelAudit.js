// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');

const HighLevelAuditSchema = new mongoose.Schema({
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot'
  },
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  },
  environment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Environment',
  },
  position: {
    type: String,
  },
  time: {
    type: Number,
  },
}, {timestamps: true} );

const populateArray = [
  {path: 'robot', select: '_id serialNumber'},
  {path: 'task', select: '_id name status'},
  {path: 'environment', select: '_id name'},
]

HighLevelAuditSchema.statics.populateArray = function() {
  return populateArray;
}

module.exports = mongoose.model('HighLevelAudit', HighLevelAuditSchema);
