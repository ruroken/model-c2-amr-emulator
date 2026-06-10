// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const mongoose = require('mongoose');

SequenceSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});


module.exports = mongoose.model('Sequence', SequenceSchema);