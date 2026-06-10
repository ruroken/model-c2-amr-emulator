// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const {Liquid} = require('liquidjs');
const lengine = new Liquid();
const sendEmail = require('./mailer');
const User = require('../models/User');
const {TaskPriority} = require('../utils/tasks');
const { EventTypes, formatDateAndTime, Role } = require('./index');

const emailFooter = `You have received this notification because you have enabled it in Quasi Cloud Connect software
To change your notification preferences, please click here: https://connect.quasi.ai and go to Settings`;

const default_user_select = '-password -__v -resetPasswordToken -resetPasswordExpires -refreshToken';

const notificationTemplate = `
    {{ title }}
    <br><br>
    {{ content }}
    <br>
    Date: {{ date }}
    <br>
    ${emailFooter}
`;

// May be changed after ChargingEvent created
const chargingEventContent = (station, robot, chargingEvent, dateFormat, timeFormat) => {
  return `
     Robot: ${robot.serialNumber}<br>
     Charging Station: ${station.serialNumber}<br>
     In: ${formatDateAndTime(chargingEvent.inTimestamp, dateFormat, timeFormat)}<br>
     Out: ${formatDateAndTime(chargingEvent.outTimestamp, dateFormat, timeFormat)}<br>
     Enegry used: ${chargingEvent.energyUsed}<br>
     Battery In Charge: ${chargingEvent.batteryIn}<br>
     Battery Out Charge: ${chargingEvent.batteryOut}<br>
     Rate of charge: ${chargingEvent.rate}
  `;
};

const robotEventContent = ({task, robot, exception}) => {
  return `
    Robot: ${robot?.serialNumber}<br>
    Task: ${task.name}<br>
    Type: ${task.type?.name}<br>
    Priority: ${Object.keys(TaskPriority).find(key => TaskPriority[key] === task.priority)}<br>
    Source: ${task.source?.environment.name} → ${task.source?.name}<br>
    Destination: ${task.destination?.environment.name} → ${task.destination?.name}<br>
    ${!!exception ? `Exception: ${exception} <br>` : ''}
  `;
};

const robotNotification = async (
  {
    task,
    station,
    robot,
    stationEvent,
    eventType,
    date = new Date(),
    exception = false,
  }) => {
  try {
    const content = (dateFormat, timeFormat) => (
      eventType === EventTypes.chargingEvents
        ? chargingEventContent(station, robot, stationEvent, dateFormat, timeFormat) : robotEventContent({
          task,
          robot,
          exception
        })
    );

    const users = await User.find({
      $or: [
        {
          'settings.notification.robotEvent': 'all',
          company: robot?.company || task.company
        },
        {
          'settings.notification.robotEvent': 'all',
          role: Role.Admin
        },
        {'settings.notification.robots': robot?._id}
      ],
      'settings.notification.eventTypes': eventType
    }).select(default_user_select);

    const emailRequest = users.map(user => {
      return async () => {
        const { dateFormat, timeFormat } = user.settings;
        const html = await lengine.parseAndRender(notificationTemplate,
          {title: eventType, content: content(dateFormat, timeFormat), date: formatDateAndTime(date, dateFormat, timeFormat), exception});

        return await sendEmail({to: user.email, subject: '[Quasi Cloud Connect] Robot Notification', html});
      }
    })

    return Promise.all(emailRequest.map(request => request()));
  } catch (e) {
    console.error(e)
  }
};

module.exports = {
  robotNotification,
};
