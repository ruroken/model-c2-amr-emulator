// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose');
let ejs = require('ejs');
const validator = require('validator');
const logger = require('../logger');
const Environment = require('./Environment');
const Snapshot = require('./Snapshot');
const Task = require('./Task');
const RobotMap = require('./RobotMap');

const SoftwareUpdate = require('./SoftwareUpdates');
const CustomError = require('../errors');
const tmp = require('tmp');
const archiver = require('archiver');
const {
  getGridFSFiles,
  createGridFSReadStream,
  createGridFSWriteStream,
  deleteGridFSFile,
  getGridFSBucket,
} = require('../db/gridfs-service');

const MovementChunk = require('./MovementChunk');
const LowLevelAudit = require('./LowLevelAudit');
const { TaskStatus } = require('../utils/tasks');
const { RobotType } = require('../utils/robotType');
const { RobotMode } = require('../utils/robotMode');
const { BatteryStatus } = require('../utils/batteryStatus');
const fs = require('fs');
const path = require('node:path');
const sizeOf = require('image-size');
const { spawn } = require('node:child_process');
const yaml = require('js-yaml');
const os = require('node:os');
//const { spawn } = require('node:child_process');
const TaskType = require('./TaskType');
const { StatusCodes } = require('http-status-codes');
const Versions = require('compare-versions');

var diffHistory = require('../db/audit-trail').plugin;
const { runUntar, copyFileToDb, copyDbToFile } = require('../utils');
const { createToken } = require('../utils/jwtCookies');

function escapeXml(text) {
  return String(text).replace(/(['"<>&'])(\w+;)?/g, (match, char, escaped) => {
    if (escaped) return match;

    switch (char) {
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
    }
  });
}
const jsonToString = (json) => {
  const sjson = JSON.stringify(json);
  return escapeXml(sjson);
};

// const RobotStatusSchema = new mongoose.Schema({
//   battery: {
//     type: Number, // %
//   },
//   uptime: {
//     type: Number, // in seconds
//   },
// });

const RobotSchema = new mongoose.Schema(
  {
    serialNumber: {
      type: String,
      // required: [true, 'Please provide Serial Number'],
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Please provide name'],
    },
    assemblyDate: {
      type: Date,
      // required: [true, 'Please provide assembly date'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
    },
    environment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Environment',
    },
    model: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RobotModel',
    },
    modelName: {
      type: String,
    },
    modelType: {
      type: String,
      enum: RobotType.All,
      required: [true, 'Please provide type'],
    },
    comments: {
      type: String,
    },
    mode: {
      type: String,
      enum: RobotMode.All,
      default: RobotMode.Navigation,
    },
    status: {
      battery: {
        // %
        type: Number,
        min: 0,
        max: 100,
      },
      battery_status: {
        type: String,
        enum: BatteryStatus.All,
      },
      uptime: Number, // in seconds
      temperature: Number,
      pressure: Number,
      humidity: Number,
      airQuality: Number,
      robot_odometry: Number, // im meters
      software_version: String,
      pose: {},
      navigationFeedback: {},
    },
    authToken: String,
    lastSeen: {
      type: Date,
    },
    online: Boolean,
    currentTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
    softwareUpdate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SoftwareUpdates',
    },
    events: [],
    imageFile: {
      type: mongoose.Schema.Types.ObjectId,
    },
    preferredChargingStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChargingStation',
    },
    // waypoints: {
    //   type: [
    //     {
    //       index: String,
    //       text: String,
    //       x: Number,
    //       y: Number,
    //       angle: Number,
    //     },
    //   ],
    // },
    routes: {
      type: [
        {
          name: String,
          isLoop: Boolean,
          ready: Boolean,
          map: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'RobotMap',
          },
          waypoints: [
            {
              map: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'RobotMap',
              },
              waypointName: String,
              waitTime: Number,
              waitBehaviour: String,
              buttonText: String,
              messageText: String,
              voice: String,
              announcementText1: String,
              announcementText2: String,
              announcementFile1: mongoose.Schema.Types.ObjectId,
              announcementFile2: mongoose.Schema.Types.ObjectId,
            },
          ],
        },
      ],
    },
    routesUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    activeRobotMap: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RobotMap',
    },
    apiLevel: { type: String, default: 'disabled' },
    // keepOut: {
    //   type: [
    //     [{
    //       x: Number,
    //       y: Number,
    //     }],
    //   ],
    // },
    // mapFile: {
    //   type: mongoose.Schema.Types.ObjectId,
    // },
    // mapImage: {
    //   type: mongoose.Schema.Types.ObjectId,
    // },
    // mapDescr: {
    //   type: Object,
    // },
    // mapUUID: {
    //   type: Object,
    // },
    lockPin: {
      type: String,
    },
  },
  { timestamps: true }
);

RobotSchema.methods.genAuthToken = async function () {
  let payload = { robotId: this._id, serialNumber: this.serialNumber };
  const env = await Environment.findOne({ _id: this.environment });
  if (env) {
    payload.environment = {
      envId: env._id,
      description: env.description,
      mapVersion: env.mapVersion || 0,
    };
  }
  const token = await createToken(payload, process.env.ACCESS_TOKEN_SECRET);
  this.authToken = token;
  await this.save();
  return token;
};

RobotSchema.methods.toDTO = function () {
  var obj = this.toObject();
  delete obj.authToken;
  delete obj.__v;
  delete obj.lockPin;
  if (!obj.mode) obj.mode = RobotMode.Navigation;
  return obj;
};

const populateArray = [
  { path: 'company', select: '_id name isAdvancedNavigation' },
  { path: 'environment', select: '_id name mapDescr' },
  { path: 'currentTask', select: '_id name status' },
  { path: 'preferredChargingStation', select: '_id serialNumber' },
  { path: 'softwareUpdate', select: '_id version' },
  { path: 'model' },
  {
    path: 'routes',
    populate: {
      path: 'waypoints.map', // внутри них — поле waypoints.map
      model: 'RobotMap',
      select: '_id name mapImage mapDescr mapUUID', // явно указываем модель, если надо
    },
  },
];
const populateArrayForList = [
  { path: 'company', select: '_id name' },
  { path: 'environment', select: '_id name' },
  { path: 'currentTask', select: '_id name status' },
];

RobotSchema.statics.populateArray = function () {
  return populateArray;
};
RobotSchema.statics.populateArrayForList = function () {
  return populateArrayForList;
};

// RobotSchema.pre(['find', 'findOne'], function() {
//   this.populate(populateArray);
// })

// RobotSchema.post('save', function(doc, next) {
//   doc.populate(populateArray).then(next)
// });

RobotSchema.methods.uploadImage = async function (req) {
  let stream = await createGridFSWriteStream(req, {
    ref: { model: 'Robot', path: 'imageFile' },
  });
  //console.log(stream.id);
  if (this.imageFile) {
    try {
      await deleteGridFSFile(this.imageFile);
    } catch (e) {}
  }
  this.imageFile = stream.id;
  //  console.log(this)
  await this.save();
};

RobotSchema.methods.downloadImage = async function (res) {
  if (!this.imageFile) {
    throw new CustomError.NotFoundError(
      `Image for robot ${this.serialNumber} not found`
    );
  }
  const image = await getGridFSFiles(this.imageFile);
  if (!image) {
    throw new CustomError.NotFoundError(
      `Image for robot ${this.serialNumber} not found`
    );
  }
  const contentType = image.metadata?.contentType || image.contentType;
  if (contentType) res.setHeader('content-type', contentType);
  res.setHeader('Content-Length', image.length);
  const readStream = await createGridFSReadStream(this.imageFile);
  readStream.pipe(res);
};

RobotSchema.methods.updateStatus = async function (data) {
  //console.log("RobotSchema.methods.updateStatus", data)
  const {
    navigationFeedback,
    pose,
    task,
    justRebooted,
    robot_mode,
    environment,
    ...rest
  } = data;
  rest.battery_status = BatteryStatus.All[rest.battery_status];
  this.status = { ...this.status, ...rest };
  this.status.pose = pose;
  this.status.navigationFeedback = navigationFeedback;
  if (pose) {
    if (pose.orientation) {
      const sinyCosp =
        2 *
        (pose.orientation.w * pose.orientation.z +
          pose.orientation.x * pose.orientation.y);
      const cosyCosp =
        1 -
        2 *
          (pose.orientation.y * pose.orientation.y +
            pose.orientation.z * pose.orientation.z);
      this.status.pose.angle = Math.atan2(sinyCosp, cosyCosp);
    } else {
      this.status.pose.angle = 0;
    }
  }
  //console.log(pose)

  this.mode = Object.values(RobotMode).find((e) => robot_mode === e);
  this.environment = mongoose.Types.ObjectId.isValid(environment)
    ? await Environment.findOne({ _id: environment })
    : undefined;

  // if (pose && pose.timestamp) {
  //   const { position } = pose;
  //   if (position?.x && position?.y)
  //     MovementChunk.addPosition(this, position, new Date(pose.timestamp));
  // }

  this.lastSeen = Date.now();
  if (justRebooted && this.currentTask) {
    const ctask = await Task.findOne({ _id: this.currentTask });
    if (ctask) {
      this.currentTask = null;
      ctask.finishedAt = Date.now();
      ctask.status = TaskStatus.Failed;
      ctask.events.push({
        timestamp: ctask.finishedAt,
        msg: 'Task failed because of robot reboot',
      });
      await ctask.save();
    }
  }
  await this.constructor.collection.updateOne(
    { _id: this._id },
    { $set: {
      status:      this.status,
      lastSeen:    this.lastSeen,
      mode:        this.mode,
      environment: this.environment?._id ?? this.environment,
      currentTask: this.currentTask,
    }}
  );
};

RobotSchema.methods.countAssignedTasks = async function () {
  const tc = await Task.countDocuments({
    robot: this._id,
    status: TaskStatus.Assigned,
  });
  return tc;
};

RobotSchema.methods.unassignedAllTasks = async function () {
  const def_tt = await TaskType.findOne({ name: 'Pick and Place' });
  for await (let task of Task.find({
    robot: this._id,
    status: TaskStatus.Assigned,
  })) {
    //console.log(task)
    task.status = TaskStatus.Pending;
    task.robot = null;
    task.finishedAt = null;
    task.startedAt = null;
    if (!task.type) {
      //console.log(def_tt)
      task.type = def_tt;
    }
    task.events.push({
      timestamp: Date.now(),
      msg: `Task unassigned from robot ${this.serialNumber}`,
    });
    await task.save();
  }
};
const timeDistance = (date1, date2) => {
  let distance = Math.abs(date1 - date2);
  const hours = Math.floor(distance / 3600000);
  distance -= hours * 3600000;
  const minutes = Math.floor(distance / 60000);
  distance -= minutes * 60000;
  const seconds = Math.floor(distance / 1000);
  return `${hours}:${('0' + minutes).slice(-2)}:${('0' + seconds).slice(-2)}`;
};

RobotSchema.methods.addMovementEvent = async function (data) {
  let ed = new Date(data.end_time);
  let sd = new Date();
  sd.setTime(ed.getTime() - data.duration * 1000);
  let mv = new MovementChunk({
    robot: this._id,
    environment: this.environment?._id,
    company: this.company?._id,
    dist: data.distance,
    status: data.status,
    movementTo: data.destination,
    details: data.details,
    startDate: sd,
    endDate: ed,
    elapsedTime: timeDistance(sd, ed),
  });
  await mv.save();
};

RobotSchema.methods.annotateSnapshot = async function (data) {
  const file = data.imageFile;
  if (!file || !mongoose.Types.ObjectId.isValid(file)) {
    logger.error({ message: `Invalid snapshot file: ${file}`, color: 'red' });
    return;
  }

  const file_id = mongoose.Types.ObjectId(file);
  const image = await getGridFSFiles(file_id);
  if (!image) {
    logger.error({
      message: `Snapshot file doesn't exist: ${file_id.toString()}`,
      color: 'red',
    });
    return;
  }

  let snapshot = await Snapshot.findOne({ robot: this._id, file: file_id });
  if (!snapshot)
    snapshot = new Snapshot({
      robot: this._id,
      file: file_id,
      date: new Date(),
    });

  snapshot.tag = data.tag;
  if (data.timestamp) snapshot.date = new Date(data.timestamp);

  snapshot.task = mongoose.Types.ObjectId.isValid(data.task)
    ? await Task.findOne({ _id: data.task })
    : undefined;

  await snapshot.save();
};

RobotSchema.methods.updateDiagnostic = async function (data) {
  for (const msg of data) {
    const rec = { robot: this._id, ...msg };
    if (!rec.message) {
      rec.message = rec.level === 0 ? 'No Errors' : 'Unknown Error';
    }
    //console.log(JSON.stringify(rec))
    const diagnosticStatus = new LowLevelAudit(rec);
    await diagnosticStatus.save();
  }
};

// RobotSchema.methods.updateWaypoints = async function (data) {
//   //console.log(data, this.waypoints)
//   const old_wp = this.waypoints.map((w) => {
//     return { index: w.index, text: w.text, x: w.x, y: w.y, angle: w.angle };
//   });
//   let wp = [];
//   for (const [idx, obj] of Object.entries(data)) {
//     wp.push({
//       index: idx,
//       text: obj.name,
//       x: Number(obj.x),
//       y: Number(obj.y),
//       angle: Number(obj['θ']),
//     });
//   }
//   if (JSON.stringify(old_wp) != JSON.stringify(wp)) {
//     //console.log(wp, old_wp)
//     this.waypoints = wp;
//     await this.save();
//   }
// };

// RobotSchema.methods.updateRoute = async function (data) {
//   // const mp3 = await openai.audio.speech.create({
//   //   model: "tts-1",
//   //   voice: "alloy",
//   //   input: data.waypoints[0].announcementText,
//   // });
//   //
//   // const buffer = Buffer.from(await mp3.arrayBuffer());
//   //
//   // console.log(buffer);
//
//     this.routes = data;
//     await this.save();
// };

RobotSchema.methods.dumpMapFiles = async function () {
  if (!this.mapImage) {
    throw new CustomError.NotFoundError(
      `MapImage for robot ${this.serialNumber} not found`
    );
  }
  const mapImage = await getGridFSFiles(this.mapImage);
  if (!mapImage) {
    throw new CustomError.NotFoundError(
      `MapImage for robot ${this.serialNumber} not found`
    );
  }

  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'map-'));

  const streams = [
    copyDbToFile(path.join(folder, 'rtabmap.png'), this.mapImage),
  ];

  if (this.mapDescr) {
    const yamlStr = yaml.dump(this.mapDescr);
    fs.writeFileSync(path.join(folder, 'rtabmap.yaml'), yamlStr, 'utf8');
  }

  await Promise.all(streams);
  return folder;
};

RobotSchema.methods.downloadMaps = async function (res, robotMaps) {
  if (!Array.isArray(robotMaps) || robotMaps.length === 0) {
    throw new CustomError.NotFoundError(`No images provided`);
  }

  const tmpFile = tmp.fileSync({ postfix: '.zip' });
  const output = fs.createWriteStream(tmpFile.name);
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.pipe(output);

  for (const robotMap of robotMaps) {
    const image = await getGridFSFiles(robotMap.mapImage);
    if (!image) continue;

    const readStream = await createGridFSReadStream(robotMap.mapImage);
    const fileName =
      `${robotMap.mapUUID}_${image.filename}` || `${robotMap.mapUUID}.png`;

    archive.append(readStream, { name: fileName });
  }

  await archive.finalize();

  output.on('close', () => {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="maps.zip"');
    res.setHeader('Content-Length', fs.statSync(tmpFile.name).size);

    const fileStream = fs.createReadStream(tmpFile.name);
    fileStream.pipe(res);

    fileStream.on('close', () => {
      tmpFile.removeCallback();
    });
  });

  archive.on('error', (err) => {
    tmpFile.removeCallback();
    throw err;
  });
};

RobotSchema.methods.downloadMap = async function (res, mapData) {
  if (!mapData?.mapImage) {
    throw new CustomError.NotFoundError(
      `Image for robot ${this.serialNumber} not found`
    );
  }

  const image = await getGridFSFiles(mapData?.mapImage);

  if (!image) {
    throw new CustomError.NotFoundError(
      `Image for robot ${this.serialNumber} not found`
    );
  }

  const contentType = image.metadata?.contentType || image.contentType;
  if (contentType) res.setHeader('content-type', contentType);
  res.setHeader('Content-Length', image.length);
  const readStream = await createGridFSReadStream(mapData?.mapImage);
  readStream.pipe(res);
};

addPaddingToWav = function (in_fpath) {
  return new Promise((resolve, reject) => {
    const out_fpath = `${in_fpath}.wav`;
    const sox = spawn('sox', ['-v', '1.4', in_fpath, out_fpath, 'pad', '0.4']);
    sox.stderr.on('data', (e) =>
      logger.error({ message: e.toString(), color: 'yellow' })
    );
    sox.on('exit', (code) => {
      if (code != 0) {
        const msg = `sox fialed with code ${code}`;
        logger.error({ message: msg, color: 'red' });
        reject(msg);
      } else {
        fs.rmSync(in_fpath);
        resolve(out_fpath);
      }
    });
    sox.on('error', (err) => {
      //fs.rmSync(in_fpath)
      logger.error({ message: err.message, color: 'red' });
      reject(msg);
    });
  });
};

const exportWavFile = function (folder, db_file_id) {
  const fname = path.join(folder, db_file_id.toString());
  return copyDbToFile(fname, db_file_id)
    .then(() => addPaddingToWav(fname))
    .catch((e) =>
      logger.error({ message: `Can not copy to wav ${e}`, color: 'red' })
    );
};

const exportWaypointFiles = function (folder, wp) {
  const promises = [];
  if (wp.announcementFile1) {
    promises.push(exportWavFile(folder, wp.announcementFile1));
  }
  if (wp.announcementFile2) {
    promises.push(exportWavFile(folder, wp.announcementFile2));
  }
  return Promise.all(promises);
  // if (promises.length > 0) {
  //   await Promise.all(promises)
  // }
};

const exportRoute = async function (folder, robot, route, rindex, btTemplate) {
  //const rfolder = path.join(folder, route._id.toString());
  const rfolder = path.join(folder, rindex.toString());
  fs.mkdirSync(rfolder);

  if (route.waypoints && route.waypoints.length > 0) {
    await Promise.all(
      route.waypoints.map((wp) => exportWaypointFiles(rfolder, wp))
    );
  }
  const rmap = await RobotMap.findOne({ _id: route.map }).lean();
  const metadata = {
    route_name: route.name,
    route_id: route._id.toString(),
    waypoints_count: route.waypoints.length,
    waypoints_names: route.waypoints.map((wp) => {return wp.waypointName}),
    is_loop: route.isLoop,
    map_id: rmap?.mapUUID,
    map_name: rmap?.name,
  };
  fs.writeFileSync(
    path.join(rfolder, 'metadata.json'),
    JSON.stringify(metadata),
    'utf8'
  );
  const btree = ejs.render(btTemplate, { robot, route, jsonToString, escapeXml });
  fs.writeFileSync(path.join(rfolder, 'btree.xml'), btree, 'utf8');
};

const prepareRoutesData = async function (routes, robot) {
  const tname =
    Versions.satisfies(robot.status.software_version, '^3.1.0') 
      ? 'Cart Navigation V3.1' : Versions.satisfies(robot.status.software_version, '^3.0.0') 
      ? 'Cart Navigation V3' :
        'Cart Navigation'
  //console.log(robot.status.software_version, tname);
  const tt = await TaskType.findOne({ name: tname });
  //console.log(tname, tt);

  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'routes-'));

  await Promise.all(
    routes.map((route, rindex) => exportRoute(folder, robot, route, rindex, tt.btTemplate))
  );
  return folder;
};

RobotSchema.methods.downloadRouteData = async function (res, next) {
  if (this.routes && this.routes.length > 0) {
    // const routes_ready = !this.routes.some((route) => route.ready !== true)
    // if (!routes_ready) {
    // const msg = `Routes for robot ${this._id} are not ready yet`
    // logger.warn({ message: msg, color: 'yellow' });
    // res.statusMessage = 'Routes are not ready yet'
    // return res.status(StatusCodes.NO_CONTENT).end()
    //return next(new CustomError.BadRequestError(`Routes for robot ${this._id} are not ready yet`))
    // }
    //    return next(new CustomError.BadRequestError('just stop'))
    try {
      const robot = this;
      const folder = await prepareRoutesData(this.routes, this);
      //console.log( 'before tar', folder)
      fs.readdir(folder, function (err, files) {
        if (err) {
          logger.error({ message: err.message, color: 'red' });
          return next(err);
        }

        res.setHeader('content-type', 'application/x-xz');
        res.setHeader('routes-updated-at', robot.routesUpdatedAt?.toISOString());
        //console.log(files)
        const tar = spawn('tar', ['-C', folder, '-cJf', '-', ...files], {
          env: { XZ_OPT: '-T0', ...process.env },
        });
        //tar.stdout.on('data', d => console.log(d.toString()));
        tar.stderr.on('data', (e) =>
          logger.warn({ message: e.toString(), color: 'yellow' })
        );

        tar.on('exit', (code) => {
          //console.log('routes folder', folder)
          fs.rmSync(folder, { recursive: true });
          if (code != 0) {
            const msg = `tar fialed with code ${code}`;
            logger.error({ message: msg, color: 'red' });
            return next(new CustomError.BadRequestError(msg));
          }
        });
        tar.on('error', (err) => {
          fs.rmSync(folder, { recursive: true });
          logger.error({ message: err.message, color: 'red' });
          return next(err);
        });
        tar.stdout.pipe(res);
      });
    } catch (e) {
      logger.error({ message: `Can not generate routes ${e}`, color: 'red' });
      res.statusMessage = 'No routes';
      return res.status(StatusCodes.NO_CONTENT).end();
    }
  } else {
    const msg = `No routes for robot ${this._id}`;
    logger.warn({ message: msg, color: 'yellow' });
    res.statusMessage = 'No routes';
    return res.status(StatusCodes.RESET_CONTENT).end();
  }
};

RobotSchema.plugin(diffHistory, {
  omit: [
    'updatedAt',
    '__v',
    'status',
    'lastSeen',
    'mapImage',
    'mapUUID',
    'imageFile',
    'mapDescr',
    'announcementFile1',
    'announcementFile2',
    '_t',
  ],
}); //, 'routes', 'events'] });


module.exports = mongoose.model('Robot', RobotSchema);
