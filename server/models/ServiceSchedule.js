// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const {IntervalType, IntervalStatuses} = require("../utils/serviceShedule");

// function escapeXml(text) {
//   return String(text).replace(/(['"<>&'])(\w+;)?/g, (match, char, escaped) => {
//       if(escaped)
//           return match
//
//       switch(char) {
//           case '\'': return '&apos;'
//           case '"': return '&quot;'
//           case '<': return '&lt;'
//           case '>': return '&gt;'
//           case '&': return '&amp;'
//       }
//   })
// }
// const jsonToString = (json) => {
//   const sjson = JSON.stringify(json);
//   return escapeXml(sjson)
// }

const ServiceScheduleSchema = new mongoose.Schema({
  robot: {
    type: String,
    required: [true, 'Please provide robot model'],
  },
  name: {
    type: String,
   required: [true, 'Please provide name'],
  },
  intervalTime: {
    type: Number,
    required: [true, 'Please provide interval time'],
  },
  intervalType: {
    type: String,
    enum: IntervalType.All,
    required: [true, 'Please provide interval type'],
  },
  recurrent: {
    type: Boolean,
    required: [true, 'Please provide recurrent'],
  },
  instructions: {
     type: String,
  },
  status: {
    type: String,
    default: IntervalStatuses.Active
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  costEstimate: {
    type: Number,
    default: 0
  }
}, {timestamps: true});

// ServiceScheduleSchema.statics.forRobot = function(robot) {
//   return this.find({robot: robot._id, status: TaskStatus.Assigned});
// }

const populateArray = [
  {path: 'createdBy', select: '_id username fullname'},
]

ServiceScheduleSchema.statics.populateArray = function() {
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

module.exports = mongoose.model('ServiceSchedule', ServiceScheduleSchema);
