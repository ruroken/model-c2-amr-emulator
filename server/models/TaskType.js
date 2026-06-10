// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
var diffHistory = require("../db/audit-trail").plugin;

const TaskTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide name'],
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Please provide description']
  },
  btTemplate: {
    type: String,
    required: [true, 'Please provide BehaviorTree Template']
  }
}, {timestamps: true});

TaskTypeSchema.methods.toJSON = function() {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
}

TaskTypeSchema.plugin(diffHistory, { omit: ['updatedAt', '__v']});
module.exports = mongoose.model('TaskType', TaskTypeSchema);
