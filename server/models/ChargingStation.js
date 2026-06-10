// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const diffHistory = require("../db/audit-trail").plugin;

const ChargingStationSchema = new mongoose.Schema({
  serialNumber: {
    type: String,
    required: [true, 'Please provide serial number'],
    unique: true
  },
  description: {
    type: String
  },
  robotPose: {
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Please provide company'],
  },
  environment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Environment',
    required: [true, 'Please provide environment'],
  },
}, { timestamps: true });

const populateArray = [
  { path: 'environment', select: '_id name mapDescr', populate: { path: 'company', select: '_id name' } },
];

ChargingStationSchema.statics.populateArray = function () {
  return populateArray;
}

ChargingStationSchema.methods.toJSON = function () {
  var obj = this.toObject();
  delete obj.__v;
  delete obj.events;
  return obj;
}

ChargingStationSchema.plugin(diffHistory, { omit: ['updatedAt', '__v']});

module.exports = mongoose.model('ChargingStation', ChargingStationSchema);
