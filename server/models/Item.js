// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const validator = require('validator');
const chalk = require('chalk');
const { ShapeHint } = require('../utils/items');
const logger = require('../logger');
var diffHistory = require('../db/audit-trail').plugin;

const ItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide name'],
    },
    description: {
      type: String,
      //    required: [true, 'Please provide description'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Please provide company'],
    },
    shapeHint: {
      type: String,
      enum: ShapeHint.All,
      default: ShapeHint.Mesh,
      required: [true, 'Please provide shape hint'],
    },
    detectionLabel: {
      type: String,
      required: [true, 'Please provide detection label'],
    },
    //
    pressure: {
      type: Number,
      min: 1,
      max: 5,
      default: 3,
    },
    // oz ?
    weight: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

ItemSchema.index(
  {
    company: 1,
    name: 1,
  },
  { unique: true }
);

ItemSchema.index(
  {
    company: 1,
    detectionLabel: 1,
  },
  { unique: true }
);

ItemSchema.methods.toJSON = function () {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
};

const populateArray = [{ path: 'company', select: '_id name' }];

ItemSchema.statics.populateArray = function () {
  return populateArray;
};

// ItemSchema.pre(['find', 'findOne'], function() {
//   this.populate(populateArray);
// })

// ItemSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next);
// });

ItemSchema.plugin(diffHistory, { omit: ['updatedAt', '__v'] });
const Item = mongoose.model('Item', ItemSchema);

Item.on('index', (error) => {
  if (error) {
    console.error(chalk.red('OnIndex ItemSchema', error, error?.message));
  } else {
    // logger.info('OnIndex ItemSchema done');
  }
});

module.exports = Item;
