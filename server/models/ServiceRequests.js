// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');

const ServiceRequestsSchema = new mongoose.Schema({
  robot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Robot',
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  },
  serviceSchedule: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ServiceSchedule',
  },
  description: {
    type: String,
  },
  category: {
    type: String
  },
  type: {
    type: String
  },
  cost: {
    type: Number,
    default: 0
  },
  code: {
    type: String,
  },
  date: {
    type: String,
  },
}, {timestamps: true});

// ServiceScheduleSchema.statics.forRobot = function(robot) {
//   return this.find({robot: robot._id, status: TaskStatus.Assigned});
// }

// intervalTime intervalType recurrent instructions
const populateArray = [
  {path: 'serviceSchedule', select: '_id name intervalTime intervalType recurrent instructions status'},
  {path: 'company', select: '_id name'},
  {
    path: 'robot',
    select: '_id model serialNumber',
    populate: [{
      path: 'environment', select: '_id name'
    }]
  },
]

ServiceRequestsSchema.statics.populateArray = function() {
  return populateArray;
}

// function zeroPad(num, places) {
//   var zero = places - num.toString().length + 1;
//   return Array(+(zero > 0 && zero)).join("0") + num;
// }

// TaskSchema.pre(['find', 'findOne'], function() {
//   this.populate(populateArray)
// })

// TaskSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next)
// });

// ServiceScheduleSchema.plugin(diffHistory, { omit: ['updatedAt', '__v']});

module.exports = mongoose.model('ServiceRequests', ServiceRequestsSchema);
