// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');

const DiagnosticLevel = {
  OK: 0,
  WARN: 1,
  ERROR: 2
}
DiagnosticLevel.All = Object.values(DiagnosticLevel);

const LowLevelAuditSchema = new mongoose.Schema({
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot'
  },

  timestamp: {
    type: Date,
    required: [true],
  },
  level: {
    type: Number,
    enum: DiagnosticLevel.All,
    default: DiagnosticLevel.OK,
    required: [true],
  },
  hardware_id: {
    type: String,
  },
  name: {
    type: String,
    required: [true],
  },
  message: {
    type: String,
    required: [true],
  },
  values: {
    type: [{ _id: false, key: String, value: String }]
  }
});

const populateArray = [
  {
    path: 'robot',
    select: '_id serialNumber',
    populate: [
      {path: 'environment', select: '_id name'},
      {path: 'company', select: '_id name'}
    ]
  },
]

LowLevelAuditSchema.statics.populateArray = function() {
  return populateArray;
}

module.exports = mongoose.model('LowLevelAudit', LowLevelAuditSchema);
