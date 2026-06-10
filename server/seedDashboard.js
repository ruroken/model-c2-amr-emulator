// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const dayjs = require('dayjs');
const chalk = require('chalk');
const mongoose = require('mongoose');
const duration = require('dayjs/plugin/duration');
dayjs.extend(duration);
const Robot = require('./models/Robot');
const Workspace = require('./models/Workspace');
const TaskType = require('./models/TaskType');
const Item = require('./models/Item');
const User = require('./models/User');
const Task = require('./models/Task');
const ChargingEvent = require('./models/ChargingEvents');
const MovementChunk = require('./models/MovementChunk');
const HighLevelAudit = require('./models/HighLevelAudit');
const ChargingStation = require('./models/ChargingStation');
const { TaskStatus, TaskPriority } = require('./utils/tasks');
const {
  getRandomFromAllOrArr,
  getRandom,
  getRandomRange,
  generatePositions,
} = require('./utils');
const connectDB = require('./db/connect');
require('dotenv-flow').config();

const TASK_PER_DAY_MIN = 5;
const TASK_PER_DAY_MAX = 45;
// duration in hours
const CHARGING_DURATION_MIN = 2;
const CHARGING_DURATION_MAX = 4;
const CHARGING_PER_DAY_MIN = 6;
const CHARGING_PER_DAY_MAX = 12;
const CHARGING_HOURS_PER_DAY_LIMIT = 8;
const METERS_PER_TASK_MIN = 5;
const METERS_PER_TASK_MAX = 50;
const WORK_HOURS_MIN = 8;
const WORK_HOURS_PER_PAY_LIMIT = 14;
const DAYS_BACK = 90;

// TODO: fix energyUsed after cost module
// work 6-8; charging time 2-4 (charging events: 2-4); offline - rest
// every task: 3 - 50 meters
const seedDashboard = async () => {
  console.log('Seeding dashboard data');
  try {
    const mongoURI = `${process.env.MONGO_URI}/${process.env.MONGO_DB_NAME}`;

    await connectDB(mongoURI);
    const robots = await Robot.find({});
    const taskTypes = await TaskType.find({});
    let taskNumber = 0;
    console.log(
      'robots',
      robots.map((r) => r.serialNumber)
    );

    for (const robot of robots) {
      console.log('\nSeeding robot: ', robot.serialNumber);

      const workspaces = await Workspace.find({
        environment: robot.environment,
      });
      const items = await Item.find({ company: robot.company });
      if (items.length == 0) continue;
      const users = await User.find({ company: robot.company });
      const chargingStations = await ChargingStation.find({ robot: robot._id });

      const date = dayjs().subtract(DAYS_BACK, 'day');
      const source = workspaces[getRandom(workspaces.length)];
      const dest = workspaces.filter((ws) => !ws._id.equals(source?._id))[
        getRandom(workspaces.length - 1)
      ];

      for (let i = 0; i < DAYS_BACK; i++) {
        process.stdout.clearLine();
        process.stdout.cursorTo(0);
        process.stdout.write(`Day:${i + 1} of ${DAYS_BACK}`);
        const tasksRange = [
          ...Array(getRandomRange(TASK_PER_DAY_MIN, TASK_PER_DAY_MAX)).keys(),
        ];
        let freeTime = (24 - getRandomRange(2, 5)) * 3600;
        let workingHoursLimit = WORK_HOURS_PER_PAY_LIMIT * 3600;

        let tasks = [];
        const highLevelAudits = [];
        const movementChunks = [];
        const chargingEvents = [];

        for (const j of tasksRange) {
          if (freeTime <= 0) {
            continue;
          }
          const createdAt = date.add(
            dayjs.duration({
              days: i,
              hours: getRandom(23),
              minutes: getRandom(59),
              seconds: getRandom(59),
            })
          );
          const startedAt = createdAt.add(
            dayjs.duration({ minutes: getRandom(30) })
          );
          // const finishedAt = startedAt.add(dayjs.duration({ hours: getRandomRange(1, 2), minutes: getRandomRange(30, 59) }));
          let status = getRandomFromAllOrArr([
            ...TaskStatus.All,
            TaskStatus.Completed,
            TaskStatus.Completed,
          ]);
          const taskId = new mongoose.Types.ObjectId();

          const task = {
            _id: taskId,
            name: `TASK-0000${taskNumber}`,
            company: robot.company,
            status,
            type: getRandomFromAllOrArr(taskTypes),
            priority: getRandomFromAllOrArr(TaskPriority),
            environment: robot.environment,
            robot: robot._id,
            source: source?._id,
            destination: dest?._id,
            item: getRandomFromAllOrArr(items)?._id,
            createdAt: createdAt.$d,
            startedAt: startedAt.$d,
            createdBy: getRandomFromAllOrArr(users)?._id,
          };
          tasks.push(task);
          taskNumber++;

          if (status === TaskStatus.InProgress) {
            const movementDistance = getRandomRange(
              METERS_PER_TASK_MIN,
              METERS_PER_TASK_MAX
            );
            const startedAt = date.add(
              dayjs.duration({
                days: i,
                hours: getRandom(18),
                minutes: getRandom(59),
              })
            );
            const movement = {
              createdAt: startedAt.$d,
              robot: robot._id,
              environment: robot.environment,
              company: robot.company,
              startDate: startedAt.$d,
              endDate: startedAt.add(
                dayjs.duration({
                  hours: getRandom(2),
                  minutes: getRandom(59),
                  seconds: getRandom(59),
                })
              ).$d,
              dist: movementDistance,
              positions: generatePositions(movementDistance),
            };
            movementChunks.push(movement);
          }
        }

        const completedTasks = tasks.filter(
          (t) => t.status === TaskStatus.Completed
        );
        if (completedTasks.length > 0) {
          const maxTaskTime = WORK_HOURS_PER_PAY_LIMIT / completedTasks.length;
          const minTaskTime = WORK_HOURS_MIN / completedTasks.length;
          for (const task of completedTasks) {
            if (!(freeTime <= 0 || workingHoursLimit <= 0)) {
              const finishedAt = dayjs(task.startedAt).add(
                dayjs.duration({
                  hours: getRandomRange(minTaskTime, maxTaskTime),
                  minutes: getRandom(59),
                  seconds: getRandom(59),
                })
              );

              task.finishedAt = finishedAt.$d;
              highLevelAudits.push({
                createdAt: finishedAt.$d,
                robot: robot._id,
                task: task._id,
                environment: task.environment,
                position: 'position',
                time: finishedAt.diff(task.startedAt) / 1000,
              });
              workingHoursLimit -= finishedAt.diff(task.startedAt) / 1000;
              freeTime -= finishedAt.diff(task.startedAt) / 1000;
            }
          }
        }

        let chargingSeconds = CHARGING_HOURS_PER_DAY_LIMIT * 3600;
        const chargingPerDay = getRandomRange(
          CHARGING_PER_DAY_MIN,
          CHARGING_PER_DAY_MAX
        );

        for (let j = 0; j < chargingPerDay; j++) {
          if (!(chargingSeconds <= 0 || freeTime <= 0)) {
            (chargingSeconds <= 0 || freeTime <= 0) &&
              console.log('chargingSeconds', chargingSeconds, freeTime);
            const hours = getRandomRange(
              CHARGING_DURATION_MIN,
              chargingSeconds - CHARGING_DURATION_MAX * 3600 > 0
                ? CHARGING_DURATION_MAX
                : CHARGING_DURATION_MAX - Math.round(chargingSeconds / 3600)
            );
            const minutes = getRandom(59);
            const seconds = getRandom(59);
            chargingSeconds -= hours * 3600 + minutes * 60 + seconds;
            freeTime -= hours * 3600 + minutes * 60 + seconds;
            const inTimestamp = date.add(
              dayjs.duration({
                days: i,
                hours: getRandom(22 - hours * j),
                minutes: getRandom(59),
                seconds: getRandom(59),
              })
            );
            const chargingEvent = {
              createdAt: inTimestamp.$d,
              station: getRandomFromAllOrArr(chargingStations),
              robot: robot._id,
              company: robot.company,
              energyUsed: getRandomRange(10, 30),
              batteryIn: getRandom(20),
              batteryOut: getRandomRange(70, 100),
              rate: getRandom(10),
              inTimestamp: inTimestamp.$d,
              outTimestamp: inTimestamp.add(
                dayjs.duration({ hours, minutes, seconds })
              ).$d,
            };
            chargingEvents.push(chargingEvent);
          }
        }
        await Task.insertMany(tasks);
        await HighLevelAudit.insertMany(highLevelAudits);
        await ChargingEvent.insertMany(chargingEvents);
        await MovementChunk.insertMany(movementChunks);
      }
    }
    console.log('\nDone');
    process.exit(0);
  } catch (e) {
    console.error(chalk.red(e));
    process.exit(1);
  }
};

seedDashboard();
