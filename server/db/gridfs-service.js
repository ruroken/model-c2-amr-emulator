// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
const chalk = require('chalk');
const Grid = require('gridfs-stream');
const crypto = require('crypto');
const path = require('path');

mongoose.connection.on('error', () => {
  console.log(chalk.red('[-] Error occurred from the database'));
});

let gfs, gridFSBucket;

mongoose.connection.once('open', () => {
  gridFSBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'mapfiles',
  });
  // Init stream
  gfs = Grid(mongoose.connection.db, mongoose.mongo);
  gfs.collection('mapfiles');
  console.log(
    chalk.yellow(
      '[!] The database connection opened successfully in GridFS service'
    )
  );
});

const getGridFSFiles = (id) => {
  // console.log(id.toString());
  // return new Promise((resolve, reject) => {
  return gfs.files.findOne({ _id: id }, (err, files) => {
    // if (err) reject(err);
    // Check if files
    // if (!files || files.length === 0) {
    //   resolve(null);
    // } else {
    //   resolve(files);
    // }
  });
  // });
};

const deleteGridFSFile = (id) => {
  return gridFSBucket.delete(id);
};
const createGridFSReadStream = async (id) => {
  const obj = await getGridFSFiles(id);
  if (!obj) return null
  //return getGridFSFiles(id).then((o) => {if (!o) return null; return gridFSBucket.openDownloadStream(new mongoose.Types.ObjectId(id))});
  return gridFSBucket.openDownloadStream(new mongoose.Types.ObjectId(id))
};
const createGridFSWriteStream = (req, metadata = {}) => {
  return new Promise((resolve, reject) => {
    crypto.randomBytes(16, (err, buf) => {
      if (err) {
        return reject(err);
      }
      const filename = buf.toString('hex');
      metadata.contentType =
        req.headers['content-type'] || 'application/octet-stream';

      const stream = gridFSBucket.openUploadStream(filename, { metadata });
      stream.on('finish', function () {
        resolve(stream);
      });
      stream.on('error', function (error) {
        reject(error);
      });
      req.pipe(stream);
    });
  });
};

async function uploadToGridFS(buffer, metadata = {}) {
  return new Promise((resolve, reject) => {
    crypto.randomBytes(16, (err, buf) => {
      if (err) {
        return reject(err);
      }
      const filename = buf.toString('hex');
      if(!metadata.contentType) metadata.contentType = 'application/octet-stream';

      const uploadStream = gridFSBucket.openUploadStream(filename, { metadata });

      uploadStream.end(buffer);

      resolve(uploadStream);
    });
  });
}

const getGridFSBucket = () => {
  return gridFSBucket;
};

module.exports.getGridFSFiles = getGridFSFiles;
module.exports.createGridFSReadStream = createGridFSReadStream;
module.exports.createGridFSWriteStream = createGridFSWriteStream;
module.exports.deleteGridFSFile = deleteGridFSFile;
module.exports.getGridFSBucket = getGridFSBucket;
module.exports.uploadToGridFS = uploadToGridFS;
