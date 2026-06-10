// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
let ejs = require('ejs');
const validator = require('validator');
const {TaskStatus, TaskPriority} = require('../utils/tasks');
const TaskType = require('./TaskType');
const Sequence = require('./Sequence');
var diffHistory = require("../db/audit-trail").plugin;

function escapeXml(text) {
  return String(text).replace(/(['"<>&'])(\w+;)?/g, (match, char, escaped) => {
      if(escaped)
          return match

      switch(char) {
          case '\'': return '&apos;'
          case '"': return '&quot;'
          case '<': return '&lt;'
          case '>': return '&gt;'
          case '&': return '&amp;'
      }
  })
}
const jsonToString = (json) => {
  const sjson = JSON.stringify(json);
  return escapeXml(sjson)
}
const TaskSchema = new mongoose.Schema({
  name: {
    type: String
//    required: [true, 'Please provide name'],
  },
  comments: {
     type: String
  },
  status: {
    type: String,
    required: [true, 'Please provide status'],
    enum: TaskStatus.All,
    default: TaskStatus.Pending
  },
  type: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TaskType',
    required: [true, 'Please provide Task Type'],
  },
  priority: {
    type: Number,
    required: [true, 'Please provide priority'],
    enum: Object.values(TaskPriority),
    default: TaskPriority.Normal
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Please provide company'],
  },
  environment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Environment',
  },
  source: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace'
  },
  source_area: { _id: false, name: String, height: Number },
  destination: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace'
  },
  destination_area: { _id: false, name: String, height: Number },
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot'
  },
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: [true, 'Please provide item'],
  },
  finishedAt: {
    type: Date,
  },
  startedAt: {
    type: Date,
  },
  startAt: {
    type: Date,
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  events: [{timestamp: Date, msg: String}]
}, {timestamps: true});

TaskSchema.methods.toJSON = function() {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
}
TaskSchema.methods.prepareBTree = async function() {
  let task = this
  await task.populate(['type', 'source', 'destination', 'item'])
  return ejs.render(task.type.btTemplate, {task, jsonToString, escapeXml })
}

TaskSchema.statics.forRobot = function(robot) {
  return this.find({robot: robot._id, status: TaskStatus.Assigned});
}

const populateArray = [
  {path: 'type', select: '_id name'},
  {path: 'robot', select: '_id serialNumber'},
  {path: 'company', select: '_id name costModule'},
  {path: 'item', select: '_id name'},
  {path: 'environment', select: '_id name'},
  {path: 'createdBy', select: '_id username fullname'},
  {path: 'source', select: '_id name enviroment', populate: {path: 'environment', select: 'id name'}},
  {path: 'destination', select: '_id name enviroment', populate: {path: 'environment', select: 'id name'}}
]

TaskSchema.statics.populateArray = function() {
  return populateArray;
}

function zeroPad(num, places) {
  var zero = places - num.toString().length + 1;
  return Array(+(zero > 0 && zero)).join("0") + num;
}

TaskSchema.pre("save", async function (next) {
  if (!this.isNew) {
    return next();
  }

  var doc = this;

  Sequence.findByIdAndUpdate(
    { "_id": "TaskSeq" },
    { "$inc": { "seq": 1 } }
  ).then(async (res) => {
    if(!res) {
      await Sequence.create({ _id: "TaskSeq", seq: 1 });

      doc.name = "TASK-" + zeroPad(0, 6);
      next();
    } else {
      doc.name = "TASK-" + zeroPad(res.seq, 6);
      next();
    }
  }).catch((e) => {
    return next(e);
  })
});
// TaskSchema.pre(['find', 'findOne'], function() {
//   this.populate(populateArray)
// })

// TaskSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next)
// });

TaskSchema.methods.updateStatus = async function (data, robot) {
  //console.log("TaskSchema.methods.updateStatus", data)

  if (![TaskStatus.Canceled, TaskStatus.RequestCancel, TaskStatus.Completed, TaskStatus.Failed, TaskStatus.InProgress].includes(data.status))
    throw new CustomError.BadRequestError(`Robot reported incorrect status`);

  this.status = data.status
  this.events.push({ timestamp: data.timestamp, msg: data.msg })

  if (data.status == TaskStatus.InProgress) {
    if (!this._id.equals(robot.currentTask?._id)) {
      robot.currentTask = this
      await robot.save()

      if (!this.startedAt)
        this.startedAt = data.timestamp
    }
  } else {
    this.finishedAt = data.timestamp
    robot.currentTask = null
    await robot.save()
  }
  await this.save()
}

TaskSchema.plugin(diffHistory, { omit: ['updatedAt', '__v']});

module.exports = mongoose.model('Task', TaskSchema);
