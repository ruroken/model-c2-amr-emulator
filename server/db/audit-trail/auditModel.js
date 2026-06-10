// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const mongoose = require("mongoose");
const { Schema } = mongoose;

const historySchema = new mongoose.Schema({
  collectionName: String,
  collectionId: Schema.Types.ObjectId,
  method: String,
  diff: {},
//    user: {},
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company'
  },
  reason: String,
  version: { type: Number, min: 0 }
}, {timestamps: true});

const populateArray = [
  { path: 'user', select: '_id fullname username' },
  { path: 'company', select: '_id name' }
];

historySchema.statics.populateArray = function() {
  return populateArray;
}

historySchema.index({ collectionId: 1, collectionName: 1, version: -1 });
historySchema.index({ collectionId: 1, collectionName: 1, createdAt: -1 });
historySchema.index({ company: 1, createdAt: -1 });

module.exports = { model: mongoose.model("History", historySchema) };
