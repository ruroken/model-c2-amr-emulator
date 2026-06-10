// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.
const empty = require('deep-empty-object');
const mongoose = require('mongoose');
const logger = require('../logger');
const fs = require('fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { getGridFSBucket, getGridFSFiles } = require('../db/gridfs-service');

const TaskStatus = {
  Pending: 'pending',
  Assigned: 'assigned',
  InProgress: 'in-progress',
  Completed: 'completed',
  Failed: 'failed',
  RequestCancel: 'req-cancel',
  Canceled: 'canceled',
};

const dashfy = (s) => {
  return s.toLowerCase().replace(/\s/g, '-'); //.replace(/[&\/\\#,+()$~%.'":*?<>{}]/g, '').replace(/\s/g , "-");
};

const parseObject = (str) => {
  if (str) {
    try {
      const obj = JSON.parse(str);
      return empty.all(obj) ? null : obj;
    } catch (e) {
      logger.error({
        message: `Incorrect parameter '${str}'`,
        statusCode: 500,
      });
    }
  }
  return null;
};

const getCompanyObjectsCount = (model, name, query = {}) => {
  return async () => {
    const res = await model.countDocuments(query);

    return { [name]: res };
  };
};

const removeTime = (date = new Date()) => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const DateFormat = {
  ymd: 'Y-m-d',
  jmy: 'j-M-Y',
  dmy: 'd.m.Y',
  mdy: 'm/d/Y',
};
DateFormat.All = Object.values(DateFormat);
DateFormat.default = DateFormat.mdy;

const TimeFormat = {
  His: 'H:i:s',
  Hisu: 'H:i:s.u',
  hisA: 'h:i:s: A',
};
TimeFormat.All = Object.values(TimeFormat);
TimeFormat.default = TimeFormat.hisA;

const NumberFormat = {
  dot: '. (dot)',
  comma: ', (comma)',
};
NumberFormat.All = Object.values(NumberFormat);
NumberFormat.default = NumberFormat.dot;

const NumberSeparator = {
  none: 'none',
  comma: 'comma',
  dot: 'dot',
  apostrophe: 'apostrophe',
  space: 'space',
};
NumberSeparator.All = Object.values(NumberSeparator);
NumberSeparator.default = NumberSeparator.comma;

const MeasurementUnits = {
  metric: 'Metric',
  imperial: 'Imperial',
};
MeasurementUnits.All = Object.values(MeasurementUnits);
MeasurementUnits.default = MeasurementUnits.imperial;

const InactivityTimeout = {
  disabled: 'Disabled',
  1: 5,
  2: 15,
  3: 30,
  4: 60,
  5: 90,
  6: 180,
};
InactivityTimeout.All = Object.values(InactivityTimeout);
InactivityTimeout.default = InactivityTimeout['3'];

const EventTypes = {
  chargingEvents: 'Charging Events',
  taskAssignments: 'Task Assignments',
  taskCompletions: 'Task Completions',
  taskExceptions: 'Task Exceptions',
  robotExceptions: 'Robot Exceptions',
  robotDailyStatusReports: 'Robot Daily Status Reports',
};
EventTypes.All = Object.values(EventTypes);

const getEventType = (status) => {
  if (
    [TaskStatus.Canceled, TaskStatus.Failed, TaskStatus.RequestCancel].includes(
      status
    )
  ) {
    return EventTypes.taskExceptions;
  }
  switch (status) {
    case [
      TaskStatus.Canceled,
      TaskStatus.Failed,
      TaskStatus.RequestCancel,
    ].includes(status):
      return EventTypes.taskExceptions;
    case TaskStatus.Completed:
      return EventTypes.taskCompletions;
    case TaskStatus.Assigned:
      return EventTypes.taskAssignments;
    default:
      return null;
  }
};

const pad = (value) => {
  return value < 10 ? '0' + value : value;
};

const constructDate = (date, part) => {
  if (!date) return '';
  switch (part) {
    case 'm':
      return pad(date.getMonth() + 1);
    case 'M':
      return date.toLocaleString('default', { month: 'short' });
    case 'd':
      return pad(date.getDate());
    case 'Y':
      return date.getFullYear();
    case 'j':
      return date.getDate();
    default:
      return null;
  }
};

const constructTime = (date, format) => {
  date = new Date(date);
  switch (format) {
    case TimeFormat.His:
      return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
        date.getSeconds()
      )}`;
    case TimeFormat.Hisu:
      return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
        date.getSeconds()
      )}.${date.getMilliseconds()}`;
    case TimeFormat.hisA:
      return `${pad(date.getHours() % 12 || 12)}:${pad(
        date.getMinutes()
      )}:${pad(date.getSeconds())} ${date.getHours() >= 12 ? 'PM' : 'AM'}`;
  }
};

function formatDateAndTime(date, dateFormat, timeFormat) {
  if (!DateFormat.All.includes(dateFormat)) dateFormat = DateFormat.default;

  if (!TimeFormat.All.includes(timeFormat)) timeFormat = TimeFormat.default;

  const dateSeparator = ['-', '/', '.'].find((sep) => dateFormat.includes(sep));
  const dateParts = dateFormat.split(dateSeparator);
  const resultDate = dateParts
    .map((part) => constructDate(date, part))
    .join(dateSeparator);

  return `${resultDate} ${constructTime(date, timeFormat)}`;
}

const checkPermissions = require('./checkPermissions');
const { Role } = require('./roles');
const sendEmail = require('./mailer');
const dayjs = require('dayjs');
const isBetween = require('dayjs/plugin/isBetween');
const { Types } = require('mongoose');
dayjs.extend(isBetween);

const SettingsSchema = {
  dateFormat: {
    type: String,
    // enum: DateFormat.All,
    default: DateFormat.default,
  },
  timeFormat: {
    type: String,
    // enum: TimeFormat.All,
    default: TimeFormat.default,
  },
  numberFormat: {
    type: String,
    // enum: NumberFormat.All,
    default: NumberFormat.default,
  },
  numberSeparator: {
    type: String,
    // enum: NumberSeparator.All,
    default: NumberSeparator.default,
  },
  measurement: {
    type: String,
    // enum: MeasurementUnits.All,
    default: MeasurementUnits.default,
  },
  notification: {
    robotEvent: {
      type: String,
      enum: ['all', 'specific'],
      default: 'specific',
    },
    robots: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Robot' }],
    eventTypes: [
      {
        type: String,
        enum: EventTypes.All,
      },
    ],
  },
};

const createPeriodData = ({
  period = '7-days',
  field = 'createdAt',
  isYArray = false,
}) => {
  const data = [];
  const periodQuery = {};
  const dp = period.split('-', 2);
  let d = dayjs().startOf('day');
  const initialValue = isYArray ? [] : 0;
  if (dp[1] === 'days') {
    const daysBack = parseInt(dp[0]);
    d = dayjs()
      .startOf('day')
      .subtract(daysBack - 1, 'day');
    periodQuery[field] = { $gte: d.$d };
    for (let i = 0; i < daysBack; i++) {
      data.push([d.add(i, 'day').$d, initialValue]);
    }
  } else if (dp[1] === 'hours') {
    const hoursBack = parseInt(dp[0]);
    d = dayjs().subtract(hoursBack - 1, 'hour');
    periodQuery[field] = { $gte: d.$d };
    for (let i = 0; i < hoursBack; i++) {
      data.push([d.add(i, 'hour'), initialValue]);
    }
  }
  return { data, periodQuery };
};

const fillPeriodData = ({
  emptyData,
  elements = [],
  period = '7-days',
  field = 'createdAt',
  incrementField,
  ignorePushing = false,
  isYArray = false,
}) => {
  const result = [...emptyData].map((el) => [...el]);
  const dp = period.split('-', 2);
  let d = dayjs().startOf('day');
  if (dp[1] === 'days') {
    elements.forEach((t) => {
      const increment =
        incrementField instanceof Function
          ? incrementField(t)
          : incrementField
          ? t[incrementField]
          : 1;
      d = dayjs(t[field]).startOf('day').$d;
      const i = result.findIndex((el) => {
        return dayjs(el[0]).isSame(d);
      });
      if (i > -1) {
        if (isYArray) {
          let val = result?.[i]?.[1] ? [...result[i][1]] : [];
          result[i][1] = [...val, increment];
        } else {
          result[i][1] += increment;
        }
      } else if (!ignorePushing) {
        result.push([d, isYArray ? [] : 0]);
      }
    });
  } else if (dp[1] === 'hours') {
    elements.forEach((t) => {
      const increment =
        incrementField instanceof Function
          ? incrementField(t)
          : incrementField
          ? t[incrementField]
          : 1;
      const i = result.findIndex((el) => {
        return dayjs(el[0]).isSame(t[field], 'hour');
      });
      if (i > -1) {
        if (isYArray) {
          result[i][1] = [...result[i][1], increment];
        } else {
          result[i][1] += increment;
        }
      }
    });
  }
  return result;
};

const combineObjectsInRanges = ({ elements, mapCallback }) => {
  const result = [];
  const ranges = elements.map(mapCallback);
  ranges.sort((a, b) => (a.from.getTime() < b.from.getTime() ? -1 : 1));
  let currentFrom = ranges[0]?.from;
  let currentTo = ranges[0]?.to;
  ranges.splice(0, 1);
  ranges.forEach((range) => {
    if (
      dayjs(range.from).isBetween(currentFrom, currentTo) ||
      dayjs(range.to).isBetween(currentFrom, currentTo)
    ) {
      if (range.to.getTime() >= currentTo.getTime()) {
        currentTo = range.to;
      }
    } else {
      result.push({ from: currentFrom, to: currentTo });
      currentFrom = range.from;
      currentTo = range.to;
    }
  });
  return result;
};

// pinType used to show icons on map (0 - workspace, 1 - charging st, 2 - robot, 3 - movementChunk)
const getEnvironmentPins = (envId, model, pinType = 0) => {
  return async () => {
    if (model) {
      const res = await model
        .find({ environment: envId })
        .populate(model.populateArray());
      if (res?.length) {
        return res.map((el) => ({ ...el?._doc, pinType }));
      }
    }
  };
};

const flattenArr = (arr) => {
  return arr.reduce((flat, toFlatten) => {
    return flat.concat(
      Array.isArray(toFlatten) ? flattenArr(toFlatten) : toFlatten
    );
  }, []);
};

const getRandom = (n) => Math.floor(Math.random() * n);

const getRandomRange = (min, max) =>
  Math.floor(Math.random() * (max - min)) + min;

const getRandomFromAllOrArr = (obj) => {
  const arr = Array.isArray(obj) ? obj : Array.isArray(obj?.All) ? obj.All : [];
  return arr[getRandom(arr.length)];
};

const generatePositions = (distance) => {
  const positions = [];
  let x = Math.random() * 60 - 30;
  let y = Math.random() * 40 - 20;

  while (distance > 0) {
    const dist = Math.random() * 5 + 1;
    distance -= dist;
    const angle = getRandom(180);
    x -= Math.sin(angle) * dist;
    y -= Math.cos(angle) * dist;
    positions.push({ x, y, dist, date: Date.now() });
  }

  return positions;
};
const METER_TO_FEET = 3.28084;
const convertMeterToFeet = (val, settings) =>
  settings === 'Metric'
    ? `${val.toFixed(2)} m`
    : `${(val * METER_TO_FEET).toFixed(2)} ft`;

const runUntar = (req) => {
  return new Promise((resolve, reject) => {
    fs.mkdtemp(path.join(os.tmpdir(), 'map-'), (err, folder) => {
      if (err) {
        logger.error({ message: err.message, color: 'red' });
        return reject(err);
      }

      const tar = spawn('tar', ['-xJC', folder]);
      //const tar = spawn('bash', ["-c", "cat > /tmp/qqq.ttt"]);

      tar.stdout.on('data', (d) => console.log(d.toString()));
      tar.stderr.on('data', (e) =>
        logger.error({ message: e.toString(), color: 'red' })
      );

      tar.on('exit', (code) => {
        if (code != 0) {
          err = `tar returned with code ${code}`;
          logger.error({ message: err, color: 'red' });
          reject(err);
        } else {
          resolve(folder);
        }
      });
      tar.on('error', (err) => {
        logger.error({ message: err.message, color: 'red' });
        reject(err);
      });

      const pipe = req.pipe(tar.stdin);
      pipe.on('error', (err) => {
        logger.error({ message: err.message, color: 'red' });
        reject(err);
      });
    });
  });
};

const copyFileToDb = (filename, metadata) => {
  return new Promise((resolve, reject) => {
    const readStream = fs.createReadStream(filename);
    readStream.on('open', () => {
      const ostream = getGridFSBucket().openUploadStream(
        path.basename(filename),
        { metadata }
      );
      readStream
        .pipe(ostream)
        .on('finish', () => {
          getGridFSFiles(ostream.id)
            .then((file) => resolve(file))
            .catch((err) => reject(err));
        })
        .on('error', (err) => reject(err));
    });
    readStream.on('error', (err) => reject(err));
  });
};

const copyDbToFile = (filename, id) => {
  return new Promise((resolve, reject) => {
    getGridFSFiles(id).then((o) => {
      if (!o) {
        return reject(`File ${id} not found`);
      }
      const writeStream = fs.createWriteStream(filename);
      writeStream.on('open', () => {
        const istream = getGridFSBucket().openDownloadStream(
          new mongoose.Types.ObjectId(id)
        );
        istream
          .pipe(writeStream)
          .on('finish', () => resolve())
          .on('error', (err) => {
            reject(err);
          });
      });
      writeStream.on('error', (err) => {
        reject(err);
      });
    });
  });
};

function safeParse(json, fallback) {
  try {
    return json ? JSON.parse(json) : fallback;
  } catch {
    return fallback;
  }
}

function toObjectId(v) {
  try {
    return Types.ObjectId.createFromHexString(String(v));
  } catch {
    return null;
  }
}

function escapeRegExp(s = '') {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createSafeRegexQuery(field, value, maxLength = 100) {
  if (!value) return null;
  
  const sanitizedValue = String(value).trim();
  if (sanitizedValue.length === 0 || sanitizedValue.length > maxLength) {
    return null;
  }
  
  return { $regex: escapeRegExp(sanitizedValue), $options: 'i' };
}

function handlerRequestFilterQuery(queryFilter) {
  let filter = {};

  if (!queryFilter) return filter;

  try {
    if (queryFilter.length > 1000) throw new Error('Filter too large');

    filter = JSON.parse(queryFilter);

    if (typeof filter !== 'object' || Array.isArray(filter))
      throw new Error('Invalid filter structure');
  } catch (e) {
    console.error(`Incorrect filter parameter '${queryFilter}'`);
    filter = {};
  }

  return filter;
}

function validateTemplate(template) {
  // Prohibit dangerous constructs
  const dangerousPatterns = [
    /{%\s*exec\s*%}/,
    /{%\s*system\s*%}/,
    /{%\s*include\s*%}/,
    /{%\s*render\s*%}/,
    /{{.*\..*}}/, // Prohibit object access
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(template)) {
      throw new Error(`Dangerous template pattern detected: ${template}`);
    }
  }
  return template;
}
function validateTemplateRelaxed(template) {
  // Prohibit dangerous constructs
  const dangerousPatterns = [
    /{%\s*exec\s*%}/,
    /{%\s*system\s*%}/,
    /{%\s*include\s*%}/,
    /{%\s*render\s*%}/,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(template)) {
      throw new Error(`Dangerous template pattern detected: ${template}`);
    }
  }
  return template;
}

module.exports = {
  checkPermissions,
  sendEmail,
  Role,
  DateFormat,
  TimeFormat,
  NumberFormat,
  MeasurementUnits,
  NumberSeparator,
  InactivityTimeout,
  EventTypes,
  dashfy,
  parseObject,
  getCompanyObjectsCount,
  removeTime,
  SettingsSchema,
  formatDateAndTime,
  createPeriodData,
  fillPeriodData,
  getEnvironmentPins,
  flattenArr,
  getRandomFromAllOrArr,
  getRandom,
  getRandomRange,
  generatePositions,
  convertMeterToFeet,
  combineObjectsInRanges,
  getEventType,
  runUntar,
  copyFileToDb,
  copyDbToFile,
  safeParse,
  toObjectId,
  escapeRegExp,
  createSafeRegexQuery,
  handlerRequestFilterQuery,
  validateTemplate,
  validateTemplateRelaxed,
  TaskStatus,
};
