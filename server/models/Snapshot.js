// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');

const SnapshotSchema = new mongoose.Schema({
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot',
    required: [true],
  },
  date: {
    type: Date,
    required: [true],
  },
  file: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true]
  },
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  },
  tag: {
    type: String,
   }
})
  // {"_id":{"$oid":"63ce6594489f4743e2b40bed"},"robot":{"$oid":"62c23279184d8250cedd5db9"},"date":{"$date":{"$numberLong":"1673854298355"}},"file":{"$oid":"63ce65f0489f4743e2b40bef"}}
// 63c56a2cdafe35d2f884ce16
SnapshotSchema.index({
  'robot': 1,
  'file': 1,
  'task': 1
}, { unique: false })

module.exports = mongoose.model('Snapshot', SnapshotSchema);

