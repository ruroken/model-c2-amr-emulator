// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const validator = require('validator');
var diffHistory = require("../db/audit-trail").plugin;

const WorkspaceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide name'],
  }, 
  description: {
    type: String,
    required: [true, 'Please provide description'],
  }, 
  environment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Environment',
    required: [true, 'Please provide environment'],
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  },
  robotPose: {
  },
  areas: {
    type: [{ _id: false, name: String, height: Number }]
  },
  btParams: {
  }
}, {timestamps: true} );

WorkspaceSchema.methods.toJSON = function() {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
}

const populateArray = [
  {path: 'environment', select: '_id name mapDescr', populate: { path: 'company', select: '_id name'}}
]

WorkspaceSchema.statics.populateArray = function() {
  return populateArray;
}

// WorkspaceSchema.pre(['find', 'findOne'], function() {
//   this.populate({path: 'environment', select: '_id name', populate: { path: 'company', select: '_id name'}});
// })

// WorkspaceSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next)
// });


WorkspaceSchema.plugin(diffHistory, { omit: ['updatedAt', '__v', 'btParams']});
module.exports = mongoose.model('Workspace', WorkspaceSchema);
