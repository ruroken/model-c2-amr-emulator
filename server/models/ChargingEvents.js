// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const mongoose = require('mongoose');

const ChargingEvent = new mongoose.Schema({
  station: {type: mongoose.Schema.Types.ObjectId, ref: 'ChargingStation', required: [true, 'Please provide Station id']},
  robot: {type: mongoose.Schema.Types.ObjectId, ref: 'Robot', required: [true, 'Please provide Robot id']},
  company: {type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: [true, 'Please provide Company id']},
  inTimestamp: {type: Date},
  outTimestamp: {type: Date},
  energyUsed: {type: Number},
  batteryIn: {type: Number},
  batteryOut: {type: Number},
  rate: {type: Number},
}, { timestamps: true });
const chargingEventPopulate = [
  {path: 'robot', select: '_id serialNumber'},
  {path: 'station', select: '_id serialNumber', populate: { path: 'environment', select: '_id name mapDescr',  populate: { path: 'company', select: '_id name' } }},
  {path: 'company', select: '_id name costModule'},
];
ChargingEvent.statics.populateArray = function () {
  return chargingEventPopulate;
}

module.exports = mongoose.model('ChargingEvent', ChargingEvent);
