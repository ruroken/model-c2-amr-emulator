// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const {TaskPriority} = require('../utils/tasks');
var diffHistory = require("../db/audit-trail").plugin;

const TaskTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide Name'],
  }, 
  comments: {
     type: String
  },
  type: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TaskType',
    required: [true, 'Please provide Task Type'],
  },
  priority: {
    type: Number,
    required: [true, 'Please provide Priority'],
    enum: Object.values(TaskPriority),
    default: TaskPriority.Normal
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Please provide Company'],
  },
  environment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Environment',
  },
  source: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace'
  },
  destination: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace'
  },
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot'
  },
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: [true, 'Please provide item'],
  },
  events: [{timestamp: Date, msg: String}]
}, {timestamps: true});

TaskTemplateSchema.methods.toJSON = function() {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
}

const populateArray = [
  {path: 'type', select: '_id name'},
  {path: 'robot', select: '_id serialNumber'},
  {path: 'company', select: '_id name'},
  {path: 'item', select: '_id name'},
  {path: 'environment', select: '_id name'},
  {path: 'source', select: '_id name enviroment', populate: {path: 'environment', select: 'id name'}},
  {path: 'destination', select: '_id name enviroment', populate: {path: 'environment', select: 'id name'}}
]

TaskTemplateSchema.statics.populateArray = function() {
  return populateArray;
}

TaskTemplateSchema.plugin(diffHistory, { omit: ['updatedAt', '__v'] });
module.exports = mongoose.model('TaskTemplate', TaskTemplateSchema);
