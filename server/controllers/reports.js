// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.
const DateTime = require('luxon').DateTime;

const Task = require('../models/Task');
const ServiceRequests = require('../models/ServiceRequests');
const ChargingEvents = require('../models/ChargingEvents');
const MovementChunk = require('../models/MovementChunk');
const { createXlsxFile, createCsvFile } = require('../utils/createFiles');
const { StatusCodes } = require('http-status-codes');
const { TaskStatus, getDefaultTaskReportAdapter } = require('../utils/tasks');
const { convertMeterToFeet } = require('../utils');
const { validateReportSize } = require('../utils/reportValidator');
const REPORTS_LIMIT = 10000;

const getTaskReports = async (req, res) => {
  const {
    format = 'excel',
    startDate = null,
    endDate = null,
    robot = [],
    ...query
  } = req.query;
  const { companyId } = req.params;
  if (companyId) query.company = companyId;

  if (startDate && endDate) {
    query.updatedAt = {
      $gte: new Date(startDate).toISOString(),
      $lt: new Date(endDate).toISOString(),
    };
  }

  if (robot && robot.length) {
    query.robot = { $in: robot };
  }

  const tasks = await Task.find(query)
    .limit(REPORTS_LIMIT)
    .populate(Task.populateArray())
    .exec();

  if (!tasks || !tasks.length) {
    res.status(StatusCodes.NOT_FOUND).json({ msg: 'Tasks not found' });
  }

  validateReportSize(tasks);

  let reportPath;

  if (format === 'excel') {
    reportPath = await createXlsxFile({
      data: tasks,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'taskReports',
      adapterConfig: getDefaultTaskReportAdapter(req.user?.settings),
    });
  } else {
    reportPath = await createCsvFile({
      data: tasks,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'taskReports',
      adapterConfig: getDefaultTaskReportAdapter(req.user?.settings),
    });
  }

  if (!reportPath)
    res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Something went wrong' });

  // res.status(StatusCodes.OK).json({ tasks });
  res.download(reportPath);
};

const getProductivityReports = async (req, res) => {
  const {
    format = 'excel',
    startDate = null,
    endDate = null,
    robot = [],
    ...query
  } = req.query;

  if (startDate && endDate) {
    query.updatedAt = {
      $gte: new Date(startDate).toISOString(),
      $lt: new Date(endDate).toISOString(),
    };
  }

  if (robot && robot.length) {
    query.robot = { $in: robot };
  }

  query.status = TaskStatus.Completed;

  const productivity = await Task.find(query)
    .limit(REPORTS_LIMIT)
    .populate(Task.populateArray())
    .exec();

  if (!productivity || !productivity.length) {
    res.status(StatusCodes.NOT_FOUND).json({ msg: 'Tasks not found' });
  }

  validateReportSize(productivity);

  let reportPath;

  if (format === 'excel') {
    reportPath = await createXlsxFile({
      data: productivity,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'productivityReports',
      adapterConfig: getDefaultTaskReportAdapter(req.user?.settings),
    });
  } else {
    reportPath = await createCsvFile({
      data: productivity,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'productivityReports',
      adapterConfig: getDefaultTaskReportAdapter(req.user?.settings),
    });
  }

  if (!reportPath)
    res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Something went wrong' });

  // res.status(StatusCodes.OK).json({ tasks });
  res.download(reportPath);
};

const getServiceReports = async (req, res) => {
  const {
    format = 'excel',
    startDate = null,
    endDate = null,
    robot = [],
    ...query
  } = req.query;

  if (startDate && endDate) {
    query.updatedAt = {
      $gte: new Date(startDate).toISOString(),
      $lt: new Date(endDate).toISOString(),
    };
  }

  if (robot && robot.length) {
    query.robot = { $in: robot };
  }

  const serviceRequests = await ServiceRequests.find(query)
    .limit(REPORTS_LIMIT)
    .populate(ServiceRequests.populateArray())
    .exec();

  validateReportSize(serviceRequests);

  const adapterConfig = [
    {
      key: 'Service ID',
      value: '_id',
    },
    {
      key: 'Service Name',
      value: 'serviceSchedule.name',
    },
    {
      key: 'Service Type',
      value: 'serviceSchedule.intervalType',
    },
    {
      key: 'Service Time',
      value: 'serviceSchedule.intervalTime',
    },
    {
      key: 'Service Status',
      value: 'serviceSchedule.status',
    },
    {
      key: 'Service Recurrent',
      value: 'serviceSchedule.recurrent',
    },
    {
      key: 'Robot ID',
      value: 'robot.serialNumber',
    },
  ];

  if (!serviceRequests || !serviceRequests.length) {
    res.status(StatusCodes.NOT_FOUND).json({ msg: 'Tasks not found' });
  }

  let reportPath;

  if (format === 'excel') {
    reportPath = await createXlsxFile({
      data: serviceRequests,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'serviceReports',
      adapterConfig,
    });
  } else {
    reportPath = await createCsvFile({
      data: serviceRequests,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'serviceReports',
      adapterConfig,
    });
  }

  if (!reportPath)
    res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Something went wrong' });

  // res.status(StatusCodes.OK).json({ tasks });
  res.download(reportPath);
};

const getChargingReports = async (req, res) => {
  const {
    format = 'excel',
    startDate = null,
    endDate = null,
    robot = [],
    ...query
  } = req.query;

  if (startDate && endDate) {
    query.updatedAt = {
      $gte: new Date(startDate).toISOString(),
      $lt: new Date(endDate).toISOString(),
    };
  }

  if (robot && robot.length) {
    query.robot = { $in: robot };
  }

  const chargingEvents = await ChargingEvents.find(query)
    .limit(REPORTS_LIMIT)
    .populate(ChargingEvents.populateArray())
    .exec();

  validateReportSize(chargingEvents);

  const adapterConfig = [
    {
      key: 'Charging ID',
      value: '_id',
    },
    {
      key: 'Client Name',
      value: 'station.company.name',
    },
    {
      key: 'Robot ID',
      value: 'robot.serialNumber',
    },
    {
      key: 'Environment Name',
      value: 'station.environment.name',
    },
    {
      key: 'Charging Station',
      value: 'station.serialNumber',
    },
    {
      key: 'Date/Time Started',
      value: 'inTimestamp',
    },
    {
      key: 'Date/Time Completed',
      value: 'outTimestamp',
    },
    {
      key: 'Time To Charge(hours)',
      value: [
        {
          keyCallback: 'startedAt',
          valueCallback: 'inTimestamp',
        },
        {
          keyCallback: 'finishedAt',
          valueCallback: 'outTimestamp',
        },
      ],
      callback: ({ startedAt, finishedAt }) => {
        if (!startedAt || !finishedAt) return '';

        const startedISO = new Date(startedAt).toISOString();
        const finishedISO = new Date(finishedAt).toISOString();

        const end = DateTime.fromISO(finishedISO);
        const start = DateTime.fromISO(startedISO);
        return end.diff(start).toFormat('h');
      },
    },
    {
      key: 'Cost of Charge',
      value: [
        {
          keyCallback: 'startedAt',
          valueCallback: 'inTimestamp',
        },
        {
          keyCallback: 'finishedAt',
          valueCallback: 'outTimestamp',
        },
        {
          keyCallback: 'energyUsed',
          valueCallback: 'energyUsed',
        },
      ],
      callback: ({ startedAt, finishedAt, energyUsed }) => {
        if (!startedAt || !finishedAt) return '';

        const startedISO = new Date(startedAt).toISOString();
        const finishedISO = new Date(finishedAt).toISOString();

        const end = DateTime.fromISO(finishedISO);
        const start = DateTime.fromISO(startedISO);
        const diff = end.diff(start, ['hours']).toObject();
        const hours = Math.floor(diff?.hours);

        return hours * Number(energyUsed);
      },
    },
  ];

  if (!chargingEvents || !chargingEvents.length) {
    res.status(StatusCodes.NOT_FOUND).json({ msg: 'Tasks not found' });
  }

  let reportPath;

  if (format === 'excel') {
    reportPath = await createXlsxFile({
      data: chargingEvents,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'chargingReports',
      adapterConfig,
    });
  } else {
    reportPath = await createCsvFile({
      data: chargingEvents,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'chargingReports',
      adapterConfig,
    });
  }

  if (!reportPath)
    res.status(StatusCodes.BAD_REQUEST).json({ msg: 'Something went wrong' });

  // res.status(StatusCodes.OK).json({ tasks });
  res.download(reportPath);
};

const getMovementReports = async (req, res) => {
  const {
    format = 'excel',
    startDate = null,
    endDate = null,
    robot = [],
    ...query
  } = req.query;
  const { companyId } = req.params;
  if (companyId) query.company = companyId;
  if (startDate) query.startDate = { $gte: new Date(startDate) };
  if (endDate) query.endDate = { $lt: new Date(endDate) };
  query.robot = { $in: robot };

  const movements = await MovementChunk.find(query)
    .limit(REPORTS_LIMIT)
    .populate(MovementChunk.populateArray());

  validateReportSize(movements);

  const adapterConfig = [
    {
      key: 'Robot ID',
      value: 'robot.serialNumber',
    },
    {
      key: 'Environment Name',
      value: 'environment.name',
    },
    {
      key: 'Company',
      value: 'company.name',
    },
    {
      key: 'Start Date',
      value: 'startDate',
    },
    {
      key: 'End Date',
      value: 'endDate',
    },
    {
      key: 'Distance',
      value: [
        {
          keyCallback: 'distance',
          valueCallback: 'dist',
        },
      ],
      callback: ({ distance }) => {
        return convertMeterToFeet(distance, req.user?.settings.measurement);
      },
    },
    {
      key: 'Movement To',
      value: 'movementTo',
    },
    {
      key: 'Status',
      value: 'status',
    },
  ];

  if (!movements || !movements.length) {
    return res
      .status(StatusCodes.NOT_FOUND)
      .json({ msg: 'Movement Chunks not found' });
  }

  let reportPath;
  if (format === 'excel') {
    reportPath = await createXlsxFile({
      data: movements,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'movementReports',
      adapterConfig,
    });
  } else {
    reportPath = await createCsvFile({
      data: movements,
      fileDir: process.env.REPORTS_DIR || 'reports/',
      fileName: 'movementReports',
      adapterConfig,
    });
  }
  if (!reportPath)
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json({ msg: 'Something went wrong' });
  res.download(reportPath);
};

const getAccountingReport = async (req, res) => {
  try {
    const {
      format = 'excel',
      startDate = null,
      endDate = null,
      robot = [],
      ...query
    } = req.query;
    const { companyId } = req.params;
    if (companyId) query.company = companyId;
    if (startDate && endDate) {
      query.updatedAt = {
        $gte: new Date(startDate).toISOString(),
        $lt: new Date(endDate).toISOString(),
      };
    }
    query.robot = { $in: robot };
    query.status = TaskStatus.Completed;

    const tasks = await Task.find(query)
      .limit(REPORTS_LIMIT)
      .populate(Task.populateArray());

    if (!tasks || !tasks.length) {
      return res.status(StatusCodes.NOT_FOUND).json({ msg: 'Tasks not found' });
    }

    validateReportSize(tasks);

    const adapterConfig = [
      ...getDefaultTaskReportAdapter(req.user?.settings),
      {
        key: 'Expense',
        value: [
          {
            keyCallback: 'expense',
            valueCallback: 'company',
          },
        ],
        callback: ({ expense }) => {
          return `$${expense.costModule.taskCost?.toFixed(2)}`;
        },
      },
      {
        key: 'Earning',
        value: [
          {
            keyCallback: 'earning',
            valueCallback: 'company',
          },
        ],
        callback: ({ earning = 0 }) =>
          `$${earning.costModule.taskProfit?.toFixed(2)}`,
      },
      {
        key: 'Profit',
        value: [
          {
            keyCallback: 'expense',
            valueCallback: 'company',
          },
          {
            keyCallback: 'earning',
            valueCallback: 'company',
          },
        ],
        callback: ({ expense = 0, earning = 0 }) =>
          `$${(
            earning.costModule.taskProfit - expense.costModule.taskCost
          )?.toFixed(2)}`,
      },
    ];

    let reportPath;
    if (format === 'excel') {
      reportPath = await createXlsxFile({
        data: tasks,
        fileDir: process.env.REPORTS_DIR || 'reports/',
        fileName: 'taskReports',
        adapterConfig,
      });
    } else {
      reportPath = await createCsvFile({
        data: tasks,
        fileDir: process.env.REPORTS_DIR || 'reports/',
        fileName: 'taskReports',
        adapterConfig,
      });
    }

    if (!reportPath)
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ msg: 'Something went wrong' });
    res.download(reportPath);
  } catch (e) {
    console.error(e);
    res.status(500).json(e);
  }
};

module.exports = {
  getTaskReports,
  getServiceReports,
  getProductivityReports,
  getChargingReports,
  getMovementReports,
  getAccountingReport,
};
