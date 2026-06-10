const mongoose = require('mongoose');

const SoftwareUpdatesSchema = new mongoose.Schema({
  date: {
    type: Date
  },
  version: {
    type: String,
  },
  robots: {
    type: []
  },
  file: {
    type: String,
  },
  public: Boolean,
  notes: {
    type: String,
  }
}, {timestamps: true});


const populateArray = []

SoftwareUpdatesSchema.statics.populateArray = function() {
  return populateArray;
}


module.exports = mongoose.model('SoftwareUpdates', SoftwareUpdatesSchema);
