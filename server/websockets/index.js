// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const WebsocketModule = require('./websocket');

let websocketModule = null;

const websocketsInit = (server) => {
  if( !websocketModule) {
    websocketModule = new WebsocketModule({noServer: true, path: "/ws"});
  
    server.on('upgrade', (request, socket, head) => {
      websocketModule.handleUpgrade(request, socket, head);
    });
  }
}

const websocketNotifyRobot = async (robot, data) => {
  if (websocketModule) {
    await websocketModule.notifyRobot(robot, data)
  }
}

const websocketIsRobotConnected = async (robot) => {
  return websocketModule && await websocketModule.isRobotConnected(robot)
}
module.exports = { websocketsInit, websocketNotifyRobot, websocketIsRobotConnected };



