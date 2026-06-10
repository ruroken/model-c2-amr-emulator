// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const { DateTime } = require('luxon');
const { formatDateAndTime, TaskStatus } = require('./index');

TaskStatus.All = Object.values(TaskStatus);

const TaskPriority = {
  Normal: 2,
  Low: 1,
  High: 3,
};
TaskPriority.All = Object.values(TaskPriority);

const getDefaultTaskReportAdapter = (userSettings) => {
  return [
    {
      key: 'Task ID',
      value: '_id',
    },
    {
      key: 'Task Name',
      value: 'name',
    },
    {
      key: 'Task Status',
      value: 'status',
    },
    {
      key: 'Task Type',
      value: 'type.name',
    },
    {
      key: 'Environment Name',
      value: 'environment.name',
    },
    {
      key: 'Client Name',
      value: 'company.name',
    },
    {
      key: 'Object Name',
      value: 'item.name',
    },
    {
      key: 'Robot ID',
      value: 'robot.serialNumber',
    },
    {
      key: 'Date/Time Start',
      value: [
        {
          keyCallback: 'startedAt',
          valueCallback: 'startedAt',
        },
      ],
      callback: ({ startedAt }) =>
        startedAt
          ? formatDateAndTime(
              startedAt,
              userSettings.dateFormat,
              userSettings.timeFormat
            )
          : '',
    },
    {
      key: 'Date/Time End',
      value: [
        {
          keyCallback: 'finishedAt',
          valueCallback: 'finishedAt',
        },
      ],
      callback: ({ finishedAt }) =>
        finishedAt
          ? formatDateAndTime(
              finishedAt,
              userSettings.dateFormat,
              userSettings.timeFormat
            )
          : '',
    },
    {
      key: 'Time To Complete(H:M:S)',
      value: [
        {
          keyCallback: 'startedAt',
          valueCallback: 'startedAt',
        },
        {
          keyCallback: 'finishedAt',
          valueCallback: 'finishedAt',
        },
      ],
      callback: ({ startedAt, finishedAt }) => {
        if (!startedAt || !finishedAt) return '';

        const startedISO = new Date(startedAt).toISOString();
        const finishedISO = new Date(finishedAt).toISOString();

        const end = DateTime.fromISO(finishedISO);
        const start = DateTime.fromISO(startedISO);
        const diff = end.diff(start).toFormat('h:m:s');

        return diff;
      },
    },
  ];
};

module.exports = { TaskStatus, TaskPriority, getDefaultTaskReportAdapter };
