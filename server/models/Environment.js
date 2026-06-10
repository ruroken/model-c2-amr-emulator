// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const validator = require('validator');
const fs = require('fs');
const yaml = require('js-yaml');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const logger = require('../logger');
const sizeOf = require('image-size');

const CustomError = require('../errors');
var diffHistory = require('../db/audit-trail').plugin;

const { getGridFSBucket, getGridFSFiles } = require('../db/gridfs-service');
const { runUntar, copyFileToDb, copyDbToFile } = require('../utils');

const EnvironmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide name'],
    },
    description: {
      type: String,
      required: [true, 'Please provide description'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Please provide description'],
    },
    mapFile: {
      type: mongoose.Schema.Types.ObjectId,
    },
    mapImage: {
      type: mongoose.Schema.Types.ObjectId,
    },
    mapDescr: {
      type: Object,
    },
    mapVersion: Number,
  },
  { timestamps: true }
);

EnvironmentSchema.methods.toJSON = function () {
  var obj = this.toObject();
  delete obj.__v;
  if (!obj.mapVersion) obj.mapVersion = 0;
  return obj;
};

// EnvironmentSchema.methods.uploadMap = async function (req) {
//   if (req.headers["content-type"] == "application/x-xz") {
//     let dimensions, new_db
//     const folder = await runUntar(req)
//     try {
//       const streams = fs.readdirSync(folder).reduce((acc, f) => {
//         const ext = path.extname(f).substring(1).toLowerCase();
//         const filePath = path.join(folder, f)
//         switch (ext) {
//           case 'db':
//             acc.push(copyFileToDb(filePath, { contentType: "application/octet-stream", ref: { model: 'Environment', path: 'mapFile' } }))
//             break
//           case 'png':
//             acc.push(copyFileToDb(filePath, { contentType: "image/png", ref: { model: 'Environment', path: 'mapImage' } }))
//             dimensions = sizeOf(filePath)
//             break
//           case 'yaml':
//             this.mapDescr = yaml.load(fs.readFileSync(filePath, 'utf8'))
//             break
//         }
//         return acc
//       }, [])
//
//       if (this.mapDescr && dimensions)
//         this.mapDescr = { ...this.mapDescr, width: dimensions.width, height: dimensions.height }
//
//       const files = await Promise.all(streams)
//       await Promise.all(files.map(async(file) => {
//         const field = file.metadata.ref.path
//         if (field === 'mapFile')
//           new_db = true
//
//         if (this[field]) {
//           try {
//             //console.log("deleting ", this[field])
//             await getGridFSBucket().delete(this[field]);
//           } catch (e) {logger.error({ message: e.message, color: 'red' })}
//         }
//         this[field] = file._id;
//       }))
//     } finally {
//       fs.rmSync(folder, { recursive: true })
//     }
//
//     if (new_db) {
//       const mv = this.mapVersion || 0;
//       this.mapVersion = mv + 1;
//     }
//     await this.save();
//   }
// }
//
// EnvironmentSchema.methods.dumpMapFiles = async function () {
//   if (!this.mapFile) {
//     throw new CustomError.NotFoundError(`MapFile for environment ${this.name} not found`);
//   }
//   const mapFile = await getGridFSFiles(this.mapFile);
//   if (!mapFile) {
//     throw new CustomError.NotFoundError(`MapFile for environment ${this.name} not found`);
//   }
//
//   const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'map-'))
//
//   const streams = [copyDbToFile(path.join(folder, 'rtabmap.db'), this.mapFile)]
//   if (this.mapImage)
//     streams.push(copyDbToFile(path.join(folder, 'rtabmap.png'), this.mapImage))
//
//   if (this.mapDescr) {
//     const yamlStr = yaml.dump(this.mapDescr)
//     fs.writeFileSync(path.join(folder, 'rtabmap.yaml'), yamlStr, 'utf8');
//   }
//
//   await Promise.all(streams)
//   return folder
// }
//
// EnvironmentSchema.methods.downloadMap = function (res, next) {
//   res.setHeader("content-type", 'application/x-xz');
//   this.dumpMapFiles().then((folder) => {
//     fs.readdir(folder, function (err, files) {
//       if (err) {
//         logger.error({ message: err.message, color: 'red' });
//         return next(err)
//       }
//
//       const tar = spawn('tar',
//         ['--transform', 's+.*/++g', '-cJf', '-', ...files.map(f => path.join(folder, f))],
//         { env: { XZ_OPT: '-T0', ...process.env } })
//       tar.on('exit', () => {
//         fs.rmSync(folder, { recursive: true })
//       })
//       tar.on('error', (err) => {
//         fs.rmSync(folder, { recursive: true })
//         logger.error({ message: err.message, color: 'red' });
//         return next(err)
//       })
//       tar.stdout.pipe(res)
//     })
//   }).catch((err) => { return next(err) })
// };

const populateArray = [
  {
    path: 'company',
    select: '_id name detectionModelVersion detectionModelFile',
  },
];

EnvironmentSchema.statics.populateArray = function () {
  return populateArray;
};

// EnvironmentSchema.pre(['find', 'findOne'], function() {
//   this.populate(populateArray);
// })

// EnvironmentSchema.post('save', function(doc, next) {
//   doc.populate('company', '_id name').then(next);
// });
EnvironmentSchema.plugin(diffHistory, {
  omit: ['updatedAt', '__v', 'mapFile'],
});
module.exports = mongoose.model('Environment', EnvironmentSchema);
