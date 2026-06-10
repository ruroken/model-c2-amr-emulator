// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const validator = require('validator');
var diffHistory = require("../db/audit-trail").plugin;
const {
  DateFormat,
  TimeFormat,
  MeasurementUnits,
  NumberSeparator,
  NumberFormat,
  InactivityTimeout
} = require('../utils');

const SystemSettingsSchema = new mongoose.Schema({
  dateFormat: {
    type: String,
    default: DateFormat.default
  },
  timeFormat: {
    type: String,
    default: TimeFormat.default
  },
  numberFormat: {
    type: String,
    default: NumberFormat.default
  },
  numberSeparator: {
    type: String,
    default: NumberSeparator.default
  },
  measurement: {
    type: String,
    default: MeasurementUnits.default
  },
  inactivityTimeout: {
    type: String,
    default: InactivityTimeout.default
  },
  showLoginMessage: {
    type: Boolean,
    default: false
  },
  loginMessage: {
    type: String,
    default: ''
  }
}, {timestamps: true} );

SystemSettingsSchema.methods.toJSON = function() {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
}

// const populateArray = [
//   {path: 'environment', select: '_id name', populate: { path: 'company', select: '_id name'}}
// ]
//
// SystemSettingsSchema.statics.populateArray = function() {
//   return populateArray;
// }

// WorkspaceSchema.pre(['find', 'findOne'], function() {
//   this.populate({path: 'environment', select: '_id name', populate: { path: 'company', select: '_id name'}});
// })

// WorkspaceSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next)
// });


// WorkspaceSchema.plugin(diffHistory, { omit: ['updatedAt', '__v']});
module.exports = mongoose.model('SystemSettings', SystemSettingsSchema);
