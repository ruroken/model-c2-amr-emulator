// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const {TaskStatus} = require("../utils/tasks");
const Task = require('../models/Task');
const Company = require('../models/Company');
const Robot = require('../models/Robot');
const ChargingEvent = require('../models/ChargingEvents');
const ServiceRequest = require('../models/ServiceRequests');
const MovementChunk = require('../models/MovementChunk');
const {StatusCodes} = require("http-status-codes");
const {createPeriodData, fillPeriodData} = require("../utils");
const {IntervalStatuses} = require("../utils/serviceShedule");
const dayjs = require("dayjs");

const getProfit = async (req, res) => {
  try {
    const { robotId, companyId } = req.params;
    const { forDashboard = false, period = '7-days', type= "", hoursRounded = '0' } = req.query;
    let query = {}
    let company = null;
    const isHoursRounded = !!Number(hoursRounded);
    if (robotId) {
      query.robot = robotId;
      const robot = await Robot.findById(robotId).select('company').populate({path: 'company', select: '_id'});
      company = await Company.findById(robot.company?._id);
    }
    if (companyId) {
      query.company = companyId;
      company = await Company.findById(companyId);
    }
    const { costModule: { taskProfit, maintenanceAdjuster, taskCost, chargeCost } } = company;

    const chargingEvents = await ChargingEvent.find({...robotId ? {robot: robotId} : {company: companyId}});

    const allServiceRequests = await ServiceRequest.find({
      ...robotId ? {robot: robotId} : {company: companyId}
    }).populate({
      path: 'serviceSchedule',
      match: { status: IntervalStatuses.Finished },
      select: '_id costModule status'
    });
    const finishedServiceRequests = allServiceRequests.filter(sr => sr.serviceSchedule);

    if (forDashboard && !type) {
      const { data: emptyData, periodQuery } = createPeriodData({period, field: 'finishedAt'});
      query = { ...query, ...periodQuery };
      const completedTasks = await Task.find({...query, status: TaskStatus.Completed}).select('finishedAt');

      const notCompletedTasks = await Task.find({
        ...robotId ? {robot: robotId} : {company: companyId},
        status: {$ne: TaskStatus.Completed},
        createdAt: periodQuery.finishedAt
      });

      const earning = fillPeriodData({
        emptyData,
        period,
        elements: completedTasks,
        field: 'finishedAt',
        incrementField: () => taskProfit
      });
      // Cost * multiplier take from service log
      // Add seed script :
      // Every task - $1
      // Charging all - 10 cent expense
      const taskExpense = fillPeriodData({
        emptyData,
        period,
        elements: notCompletedTasks,
        incrementField: () => -taskCost
      });

      const chargingExpense = fillPeriodData({
        emptyData: taskExpense,
        period,
        ignorePushing: true,
        elements: chargingEvents,
        incrementField: c => {
          const taskPrice = taskExpense.find((t) => dayjs(t[0]).isSame(c.inTimestamp));
          return -(c.outTimestamp.getTime() - c.inTimestamp.getTime()) / 1000 / 3600 * chargeCost + (taskPrice ? taskPrice[1] : 0);
        }
      });

      const maintenanceExpense = fillPeriodData({
        emptyData,
        period,
        elements: finishedServiceRequests,
        incrementField: s => -s.serivceSchedule?.costModule * maintenanceAdjuster
      });

      const expense = fillPeriodData({
        emptyData: chargingExpense,
        period,
        elements: chargingExpense,
        field: 0,
        ignorePushing: true,
        incrementField: el => {
          const maintenanceCost = maintenanceExpense.find((m) => dayjs(m[0]).isSame(el[0]));
          return el[1] + maintenanceCost ? maintenanceCost[1] : 0;
        }
      });

      const profit = fillPeriodData({
        emptyData,
        period,
        elements: earning,
        field: 0,
        incrementField: profit => profit[1] + expense.find(ex => dayjs(profit[0]).isSame(ex[0]))[1]
      });

      res.status(StatusCodes.OK).json({
        profit: {
          name: 'Profit',
          data: profit
        },
        expense: {
          name: 'Expense',
          data: expense
        },
        earning: {
          name: "Earning",
          data: earning
        }
      });
    } else if (forDashboard && type === 'movement') {
      const { data: emptyData, periodQuery } = createPeriodData({period, field: 'endDate'});
      query = { ...query, ...periodQuery };

      const movements = await MovementChunk.find({...query}).select('endDate startDate');

      const calculateHoursRoundedProfit = (data, calculatedValue) => {
        return data.reduce((acc, item) => {
          const [date, movements] = item;

          if(!Array.isArray(movements)) {
            acc.push([date, movements]);
            return acc;
          }

          let movementSingleDate = null;

          const calcMovements = movements?.reduce((acc, movement) => {
            if(!movementSingleDate || new Date(movementSingleDate).getTime() + 1000 * 60 * 60 <= movement.startDate) {
              movementSingleDate = movement.startDate;
              acc += calculatedValue;
            }

            return acc;
          }, 0);

          acc.push([date, calcMovements]);

          return acc;
        }, []);
      }

      const profit = fillPeriodData({
        emptyData,
        period,
        elements: movements,
        field: 'endDate',
        incrementField: (movement) => {
          const movementTime = movement.endDate - movement.startDate;
          const movementTimeInHours = movementTime / 1000 / 60 / 60;

          const calculatedProfit = movementTimeInHours * taskProfit;

          return isHoursRounded ? { hours: movementTimeInHours, endDate: movement.endDate, startDate: movement.startDate } : calculatedProfit;
        },
        isYArray: isHoursRounded,
      });

      const expense = fillPeriodData({
        emptyData,
        period,
        elements: movements,
        field: 'endDate',
        incrementField: (movement) => {
          const movementTime = movement.endDate - movement.startDate;
          const movementTimeInHours = movementTime / 1000 / 60 / 60;

          const calculatedExpense = taskCost * movementTimeInHours;

          return isHoursRounded ? { hours: movementTimeInHours, endDate: movement.endDate, startDate: movement.startDate } : calculatedExpense;
        },
        isYArray: isHoursRounded,
      });

      const earning = fillPeriodData({
        emptyData,
        period,
        elements: movements,
        field: 'endDate',
        incrementField: (movement) => {
          const movementTime = movement.endDate - movement.startDate;
          const movementTimeInHours = movementTime / 1000 / 60 / 60;

          const calculatedEarning = (taskProfit - taskCost) * movementTimeInHours;

          return isHoursRounded ? { hours: movementTimeInHours, endDate: movement.endDate, startDate: movement.startDate } : calculatedEarning;
        },
        isYArray: isHoursRounded,
      });

      res.status(200).json({
        profit: {
          name: 'Profit',
          data: isHoursRounded ? calculateHoursRoundedProfit(profit, taskProfit) : profit
        },
        // expense: {
        //   name: 'Expense',
        //   data: isHoursRounded ? calculateHoursRoundedProfit(expense, taskCost) : expense,
        // },
        earning: {
          name: "Earning",
          data: isHoursRounded ? calculateHoursRoundedProfit(earning, (taskProfit - taskCost)) : earning,
        }
      });
    } else {
      const taskAmount = await Task.countDocuments(query);
      const taskExpense = -taskCost * taskAmount;

      const chargingHours = chargingEvents.reduce((prev, curr) => {
        return prev + (curr.outTimestamp.getTime() - curr.inTimestamp.getTime()) / 1000 / 3600;
      }, 0);
      const chargingExpense = -chargingHours * chargeCost;
      const maintenanceExpense = finishedServiceRequests.reduce((prev, curr) => {
        return prev - curr.costModule > 0 ? curr.costModule : maintenanceAdjuster;
      }, 0);

      const expense = taskExpense + chargingExpense + maintenanceExpense;
      const profit = taskProfit * taskAmount;

      res.status(StatusCodes.OK).json({expense, profit, earning: profit + expense});
    }
  } catch (e) {
    console.log('e', e)
  }
};

module.exports = {
  getProfit,
};
