// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.
require('dotenv-flow').config();

const chalk = require('chalk');

const express = require('express');
require('express-async-errors');
const app = express();
const { websocketsInit } = require('./websockets/index');
// const { websocketsInit } = require('./websockets/socket');
const websockets = require('./websockets/index');
const connectDB = require('./db/connect');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const logger = require('./logger');
const rateLimit = require('express-rate-limit');

const corsOptions = {
  origin: 'http://localhost:3000',
  credentials: true, //access-control-allow-credentials:true
  optionSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(morgan('common'));
app.use(helmet());
app.use(express.static('./public'));
// parse form data
const REQ_SIZE_LIMIT = process.env.REQ_SIZE_LIMIT || '100kb';
app.use(express.urlencoded({ extended: true, limit: REQ_SIZE_LIMIT }));
app.use(express.json({ limit: REQ_SIZE_LIMIT }));

//app.use(cookieParser(process.env.JWT_SECRET));
app.use(cookieParser());

app.use(mongoSanitize());

// // const session = require('express-session');
// // const MongoStore = require('connect-mongo');

// // console.log(process.env.SESSION_COOKIE_NAME)
// // let sess = {
// //   name: process.env.SESSION_COOKIE_NAME || 'session-id',
// //   secret: process.env.JWT_SECRET,
// //   resave: false,
// //   saveUninitialized: false,
// //   cookie: { maxAge: 1000 * 60 * 60 * 24}, // One day
// //   store: MongoStore.create({ mongoUrl: process.env.MONGO_URI })
// // }

// if (app.get('env') === 'production') {
//   app.set('trust proxy', 1) // trust first proxy
//   sess.cookie.secure = true // serve secure cookies
// }

// app.use(session(sess));

// middleware
const notFoundMiddleware = require('./middleware/not-found');
const errorHandlerMiddleware = require('./middleware/error-handler');
// const requestHandlerMiddleware = require('./middleware/request-handler');

// app.use(requestHandlerMiddleware);
app.use((req, res, next) => {
  const loggerRequestMessage = `${
    req._remoteAddress
  } - - [${req._startTime.toISOString()}] "${req.method} ${decodeURIComponent(
    req.url
  )} HTTP/${req.httpVersion || 1}" ${res.statusCode}`;

  // logger.info({
  //   message: loggerRequestMessage,
  //   statusCode: res.statusCode,
  // });

  logger.info({ message: `${loggerRequestMessage}`, statusCode: 'good' });

  next();
});

//rate limit
app.set('trust proxy', 1);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts, please try again later',
});

const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/v1', apiLimiter);
app.use('/api/v1/auth/login', authLimiter);

// routes
const authRouter = require('./routes/auth');
const userRouter = require('./routes/users');
const loggerRouter = require('./routes/logger');
const companyRouter = require('./routes/companies');
const environmentRouter = require('./routes/environments');
const workspaceRouter = require('./routes/workspaces');
const robotRouter = require('./routes/robots');
const itemRouter = require('./routes/items');
const taskRouter = require('./routes/tasks');
const tasktypeRouter = require('./routes/taskTypes');
const robotModels = require('./routes/robotModels');
const serverRouter = require('./routes/server');
const taskTemplatesRouter = require('./routes/taskTemplates');
const chargingStationRouter = require('./routes/chargingStation');
const systemSettingsRouter = require('./routes/systemSettings');
const reportsRouter = require('./routes/reports');
const serviceScheduleRouter = require('./routes/serviceSchedule');
const serviceRequestsRouter = require('./routes/serviceRequests');
const historyRouter = require('./routes/history');
const lowLevelAuditRouter = require('./routes/lowLevelAudit');
const highLevelAuditRouter = require('./routes/highLevelAudit');
const chargingEventRouter = require('./routes/chargingEvent');
const movementChunkRouter = require('./routes/movementChunk');
const robotReassignmentsRouter = require('./routes/robotReassignments');
const softwareUpdates = require('./routes/softwareUpdates');
const snapshotRouter = require('./routes/snapshot');

//app.get( '/', (req, res) => res.send('Quasi Cloud Connect API (version 1)'));
app.use('/api/v1', serverRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/logger', loggerRouter);
app.use('/api/v1/companies', companyRouter);
app.use('/api/v1/environments', environmentRouter);
app.use('/api/v1/workspaces', workspaceRouter);
app.use('/api/v1/robots', robotRouter);
app.use('/api/v1/items', itemRouter);
app.use('/api/v1/tasks', taskRouter);
app.use('/api/v1/tasktypes', tasktypeRouter);
app.use('/api/v1/robot-models', robotModels);
app.use('/api/v1/tasktemplates', taskTemplatesRouter);
app.use('/api/v1/chargingStation', chargingStationRouter);
app.use('/api/v1/system-settings', systemSettingsRouter);
app.use('/api/v1/reports', reportsRouter);
app.use('/api/v1/service-schedule', serviceScheduleRouter);
app.use('/api/v1/service-requests', serviceRequestsRouter);
app.use('/api/v1/history', historyRouter);
app.use('/api/v1/low-level-audit', lowLevelAuditRouter);
app.use('/api/v1/high-level-audit', highLevelAuditRouter);
app.use('/api/v1/chargingEvent', chargingEventRouter);
app.use('/api/v1/movementChunk', movementChunkRouter);
app.use('/api/v1/robot-reassignments', robotReassignmentsRouter);
app.use('/api/v1/software-updates', softwareUpdates);
app.use('/api/v1/snapshot', snapshotRouter);

app.use(notFoundMiddleware);
app.use(errorHandlerMiddleware);

const port = process.env.PORT || 8082;

// console.log(process.env);
const start = async () => {
  try {
    const mongoURI = `${process.env.MONGO_URI}/${process.env.MONGO_DB_NAME}`;

    await connectDB(mongoURI);
    const server = app.listen(port, () => {
      logger.info(`Server is listening on port ${port}...`);
      // console.log(chalk.green(`Server is listening on port ${port}...`));
      websocketsInit(server);
    });
  } catch (error) {
    logger.error({ message: 'Server error', statusCode: 500, color: 'red' });
    console.error(chalk.red(error));
    process.exit(1);
  }
};

start();
