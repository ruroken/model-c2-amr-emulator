// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const { runUntar, copyFileToDb } = require('../utils');
const fs = require('fs');
const path = require('node:path');
const sizeOf = require('image-size');
const yaml = require('js-yaml');
const { getGridFSBucket } = require('../db/gridfs-service');
const logger = require('../logger');
var diffHistory = require('../db/audit-trail').plugin;

const RobotMapSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide name'],
      // unique: true,
    },
    description: {
      type: String,
    },
    robot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Robot',
    },
    zones: {
      type: [
        {
          type: {
            type: String,
          },
          options: {
            type: Object,
          },
          coords: {
            type: [
              {
                x: Number,
                y: Number,
              },
            ],
          },
        },
      ],
    },
    waypoints: {
      type: [
        {
          index: String,
          text: String,
          x: Number,
          y: Number,
          angle: Number,
        },
      ],
    },
    mapImage: {
      type: mongoose.Schema.Types.ObjectId,
    },
    mapDescr: {
      type: Object,
    },
    mapUUID: {
      type: String,
    },
    originUUID: {
      type: String
    },
    metadata: {
      type: Object,
    },
  },
  { timestamps: true }
);

RobotMapSchema.methods.toJSON = function () {
  var obj = this.toObject();
  delete obj.__v;
  return obj;
};

const populateArray = [
  {
    path: 'robot',
    select: '_id model serialNumber',
  },
];

RobotMapSchema.statics.populateArray = function () {
  return populateArray;
};

RobotMapSchema.index({ robot: 1, mapUUID: 1 });
RobotMapSchema.index({ robot: 1, originUUID: 1});

RobotMapSchema.plugin(diffHistory, { omit: ['updatedAt', '__v'] });

module.exports = mongoose.model('RobotMap', RobotMapSchema);
