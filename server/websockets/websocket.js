// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
require('dotenv').config();
const WebSocket = require('ws');
const logger = require('../logger');
const url = require('url');
const {
  verifyAccessToken,
  normalizeToken,
  getCookie,
} = require('../utils/jwtCookies');
const User = require('../models/User');
const Robot = require('../models/Robot');
const RobotMap = require('../models/RobotMap');
const Task = require('../models/Task');
const Versions = require('compare-versions');
const robot_actions = require('./robot_actions');
const {
  updateMapWaypoints,
  getRobotMap,
  getRobotMaps,
} = require('../controllers/robotMaps');
// Redis pub/sub for clustering
const { createClient } = require('redis');

class WebsocketModule {
  webSocketServer = null;

  constructor(serverOptions) {
    // Initialize WebSocket server
    this.webSocketServer = new WebSocket.Server(serverOptions);

    // Initialize Redis pub/sub
    (async () => {
      this.redisPub = createClient({ url: process.env.REDIS_URL });
      this.redisSub = this.redisPub.duplicate();
      await Promise.all([this.redisPub.connect(), this.redisSub.connect()]);
    })().catch((e) => logger.error(`Redis init error: ${e}`));

    this.init();
  }

  handleUpgrade(request, socket, head) {
    this.webSocketServer.handleUpgrade(request, socket, head, async (ws) => {
      const query = url.parse(request.url, true).query;
      let token = normalizeToken(
        getCookie(request.headers.cookie, 'accessToken')
      ) ||  query["authtoken"];

      //logger.info(`user token ${token}`);
      if (token) {
        let user = null;
        try {
          const payload = await verifyAccessToken(token);
          //logger.info(`Token payload ${payload}`);
          user = await User.findById(payload?.sub).select(
            '-password -__v -resetPasswordToken -resetPasswordExpires -refreshToken'
          );
        } catch (e) {
          logger.error({ message: `User Token error: ${e}`, color: 'red' });
        }
        if (!user) {
          socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
          socket.destroy();
          return;
        }
        ws.robotId = query.robotId;
        ws.user = user;
        this.webSocketServer.emit('connection', ws);
        return;
      }
      token = normalizeToken(query.robottoken);
      if (token) {
        try {
          const { robotId } = await verifyAccessToken(token);
          const robot = await Robot.findById(robotId).populate([
            { path: 'company', select: '_id name' },
            { path: 'environment', select: '_id name' },
          ]);
          if (robot && robot.authToken === token) {
            ws.robotId = robotId;
            ws.robot = robot;
            this.webSocketServer.emit('connection', ws);
            return;
          }
        } catch (e) {
          logger.error({ message: `Robot Token error: ${e}`, color: 'red' });
        }
      }
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
    });
  }

  init() {
    this.webSocketServer.on('connection', async (ws) => {
      if (ws.user) {
        ws.on('message', async (msg) => await this.messageFromWebClient(msg, ws));
        ws.on('close', async () => await this.onClientDisonnect(ws));
        await this.onClientConnect(ws);
      }
      if (ws.robot) {
        ws.robot = await Robot.findById(ws.robot._id).populate(
          Robot.populateArray()
        );
        ws.on('message', async (msg) => await this.messageFromRobot(msg, ws));
        ws.on('close', async () => await this.onRobotDisonnect(ws));
        await this.onRobotConnect(ws);
      }
    });
  }

  async findRobotInRedis(robotId) {
    if (!(await this.redisPub.sIsMember('robots', robotId))) {
      return null;
    }
    const current_user = await this.redisPub.hGetAll(robotId);
    return { robotId: robotId, current_user: current_user };
    //return await Robot.findById(robotId).populate( Robot.populateArray());
  }
  async sendViaRedis(dst, src, action, message) {
    //console.log( `sendViaRedis: ${dst}|${src}|${action}  ${message.type}` )
    await this.redisPub.publish(
      `${dst}|${src}|${action}`,
      JSON.stringify(message)
    );
  }

  async sendToRobotViaRedis(robotId, src, action, message) {
    await this.sendViaRedis(`robot:${robotId}`, src, action, message);
  }
  async sendToClientViaRedis(userId, src, action, message) {
    await this.sendViaRedis(`client:${userId}`, src, action, message);
  }

  async onClientConnect(ws) {
    logger.info(`ws client ${ws.user.username} connecting to ${ws.robotId}`, {color: 'green'});
    await this.redisSub.pSubscribe(
      `client:${ws.user._id.toString()}|*`,
      (message, channel) => {
        const [dst, src, action] = channel.split('|');
        const [_, uid] = dst.split(':');
        if (ws.user._id.toString() == uid) {
          //console.log("client sub:", channel)
          if (ws) {
            ws.send(message);
          }
          if (action === 'closews') {
            ws.close();
          }
        }
      }
    );
    const robot = await this.findRobotInRedis(ws.robotId);
    if (!robot) {
      ws.send(
        JSON.stringify({ type: 'controlRefused', value: 'Robot not connected' })
      );
      ws.close();
      return;
    }
    if (robot.current_user?.userid != ws.user._id.toString()) {
      await this.sendToClientViaRedis(
        robot.current_user.userid,
        `client:${ws.user._id.toString()}`,
        'closews',
        {
          type: 'controlRefused',
          value: `User "${ws.user.username}" seized control`,
        }
      );
    }
    await this.redisPub
      .multi()
      .hSet(robot.robotId, 'username', ws.user.username)
      .hSet(robot.robotId, 'userid', ws.user._id.toString())
      .exec();
    await this.sendToRobotViaRedis(
      robot.robotId,
      `client:${ws.user._id.toString()}`,
      'none',
      { type: 'manualControl', value: true }
    );
  }

  async onClientDisonnect(ws) {
    logger.info(`ws client ${ws.user.username} disconnected from robot ${ws.robotId}`, {color: 'green'});
    await this.redisSub.pUnsubscribe(`client:${ws.user._id.toString()}|*`);
    for await (const members of this.redisPub.sScanIterator('robots')) {
//      console.log("members:", members);
      for (const member of members) {
        const userid = await this.redisPub.hGet(member, 'userid');
//          console.log("userid:", userid, ws.user._id.toString());
        if (userid == ws.user._id.toString()) {
//          console.log("deleting userid:", userid, ws.user._id.toString());
          await this.sendToRobotViaRedis(member, `client:${userid}`, 'nome', {
            type: 'manualControl',
            value: false,
          });
          await this.redisPub
            .multi()
            .hDel(member, 'userid')
            .hDel(member, 'username')
            .exec();
        }
      }
    }
  }

  async onRobotConnect(rws) {
    logger.info(`ws robot connected ${rws.robotId}`, {color: 'green' });
    await this.redisPub.sAdd('robots', rws.robotId);
    await this.redisSub.pSubscribe(
      `robot:${rws.robotId}|*`,
      (message, channel) => {
        const [dst, src, action] = channel.split('|');
        const [_, rid] = dst.split(':');
        if (rws.robotId == rid) {
          //console.log("robot sub:", channel, message)
          rws.send(message);
        }
      }
    );

    const robotenv = {
      environment: rws.robot.environment?._id,
      environment_name: rws.robot.environment?.name,
      company_name: rws.robot.company?.name,
      robot_name: rws.robot.name,
      robot_sn: rws.robot.serialNumber,
      robot: rws.robotId,
      api_level: rws.robot.apiLevel,
    };
    if (rws.robot.modelName)
      robotenv.robot_model = rws.robot.modelName.split(' ')[0].toLowerCase();
    rws.send(JSON.stringify({ type: 'setEnv', value: robotenv }));

    const tc = await rws.robot.countAssignedTasks();
    if (tc > 0) {
      rws.send(JSON.stringify({ type: 'numberAssignedTasks', value: tc }));
    }
  }

  async onRobotDisonnect(rws) {
    logger.info(`robot ${rws.robotId} disconnected`, {color: 'green' });
    const robot = await this.findRobotInRedis(rws.robotId);
    if (robot?.current_user?.userid) {
      await this.sendToClientViaRedis(
        robot.current_user.userid,
        `robot:${robot.robotId}`,
        'closews',
        { type: 'controlRefused', value: 'Robot not connected' }
      );
    }
    await Promise.all([
      this.redisPub.pUnsubscribe(`robot:${rws.robotId}|*`),
      this.redisPub
        .multi()
        .sRem('robots', rws.robotId)
        .hDel(rws.robotId, 'username')
        .hDel(rws.robotId, 'userid')
        .exec(),
    ]);
  }

  async processRequestControl(ws) {
    const robot = await this.findRobotInRedis(ws.robotId);
    if (!robot) {
      ws.send(
        JSON.stringify({ type: 'controlRefused', value: 'Robot not connected' })
      );
      return;
    }
    console.log("ws curr_user:", robot.current_user, ws.user._id.toString())

    if (robot.current_user?.userid == ws.user._id.toString()) {
      ws.send(
        JSON.stringify({
          type: 'controlRefused',
          value: `User "${robot.current_user?.username}" already has manual control`,
        })
      );
      return;
    }
    await this.redisPub
      .multi()
      .hSet(robot.robotId, 'username', ws.user.username)
      .hSet(robot.robotId, 'userid', ws.user._id.toString())
      .exec();
    await this.sendToRobotViaRedis(
      robot.robotId,
      `client:${ws.user._id.toString()}`,
      'none',
      { type: 'manualControl', value: true }
    );
  }

  // preprocessClientMsg(json, ws) {
  //   if (json.type === 'action') {
  //     const value = json.value.trim();
  //     if (value.startsWith('#')) {
  //       const xml = robot_actions[value];
  //       if (!xml) {
  //         const err = `Unknown action: ${value}`;
  //         logger.error({ message: err, color: 'red' });
  //         ws.send(JSON.stringify({ type: 'errMsg', value: err }));
  //         return false;
  //       }
  //       json.value = xml;
  //     }
  //   }
  //   return true;
  // }

  async messageFromWebClient(message, ws) {
    let data;
    try {
      data = JSON.parse(message.toString());
    } catch (e) {
      logger.error(`Failed to parse JSON from client: ${message}`);
      return;
    }
    logger.info({message: `ws client msg: ${JSON.stringify(data)}, for robot: ${ws.robotId}`, color: 'blue' });
    if (data.robotId !== ws.robotId) {
      ws.send(JSON.stringify({ type: 'errMsg', value: 'Wrong robot id' }));
      return;
    }
    if (data.type === 'requestControl') {
      await this.processRequestControl(ws);
      return;
    }
    const robot = await this.findRobotInRedis(ws.robotId);
    if (!robot) {
      ws.send(
        JSON.stringify({
          type: 'errMsg',
          value: `robot "${ws.robotId}" is not connected`,
        })
      );
      return;
    }
    //if (!this.preprocessClientMsg(data, ws)) return;
    // if (ws.user._id.toString() == robot.current_user?.userid) {
    //   logger.info({message: `ws client ${ws.user.username} already has manual control for ${ws.robotId}`, color: 'yellow' });
    //   ws.send(
    //     JSON.stringify({
    //       type: 'errMsg',
    //       value: `User "${ws.user.username}" already has manual control`,
    //     })
    //   );
    //   return;
    // }
    await this.sendToRobotViaRedis(
      ws.robotId,
      `client:${ws.user._id.toString()}`,
      'none',
      data
    );
  }

  async messageFromRobot(message, rws) {
    let data;
    try {
      data = JSON.parse(message.toString());
    } catch (e) {
      logger.error(`Failed to parse JSON from robot: ${message}`);
      return;
    }
    const robot = await Robot.findById(rws.robotId).populate(
      Robot.populateArray()
    );
    const rrobot = await this.findRobotInRedis(rws.robotId);
    if (data.robotStatus) {
      // we only need to send to client (web UI) if it uses it. but it does not for now.
      // if (rrobot?.current_user?.userid) {
      //   await this.sendToClientViaRedis(
      //     rrobot.current_user.userid,
      //     `robot:${rws.robotId}`,
      //     'none',
      //     { type: 'robotStatus', value: data.robotStatus }
      //   );
      // } else {
      //   //logger.error(`Can notify robot ${rws.robotId} via redis ${JSON.stringify(data)}` );
      // }
      await robot.updateStatus(data.robotStatus);
      // const tc = await robot.countAssignedTasks();
      // if (tc > 0) {
      //   rws.send(JSON.stringify({ type: 'numberAssignedTasks', value: tc }));
      // }
    } else if (data.taskUpdate) {
      if (!data.taskUpdate.taskId) return;
      const ctask = await Task.findById(data.taskUpdate.taskId);
      if (ctask) ctask.updateStatus(data.taskUpdate, robot);
    } else if (data.clientMsg) {
      if (rrobot?.current_user?.userid) {
        await this.sendToClientViaRedis(
          rrobot.current_user.userid,
          `robot:${rws.robotId}`,
          'none',
          data.clientMsg
        );
      } else {
        //logger.error(`Can notify robot ${rws.robotId} via redis ${JSON.stringify(data)}` );
      }
    } else if (data.imageAnnotate) {
      await robot.annotateSnapshot(data.imageAnnotate);
    } else if (data.diagnosticMsg) {
      await robot.updateDiagnostic(data.diagnosticMsg);
    } else if (data.navigationResult) {
      if (rrobot?.current_user?.userid) {
        await this.sendToClientViaRedis(
          rrobot.current_user.userid,
          `robot:${rws.robotId}`,
          'none',
          {
            type: 'navigationResult',
            value: data.navigationResult,
          }
        );
      } else {
        //logger.error(`Can notify robot ${rws.robotId} via redis ${JSON.stringify(data)}` );
      }
      await robot.addMovementEvent(data.navigationResult);
    } else if (data.waypoints) {
      await updateMapWaypoints({
        waypoints: data.waypoints,
        activeRobotMap: robot.activeRobotMap,
      });
    } else if (data.updatePin) {
      robot.lockPin = data.updatePin.pin;
      await robot.save();
    } else if (data.allMaps) {
      //console.log(data.allMaps)
      if (data.allMaps.maps.length == 0) {
        logger.error(`Got empty allMap.maps array from Robot ${robot.serialNumber}` );
        return;
      }
      const allmaps = await getRobotMaps(robot._id);
      const removed = allmaps.filter(
        (m) => !data.allMaps.maps.find((cm) => cm.uuid === m.mapUUID)
      );
      if (removed.length) {
        //console.log("maps to remove:", removed)
        if (removed.find((m) => m._id.equals(robot.activeRobotMap))) {
          const am = allmaps.find(
            (m) => m.mapUUID === data.allMaps.activeMapId
          );
          if (am) {
            robot.activeRobotMap = am._id;
            await robot.save();
          }
        }
        removed.forEach(async (m) => await RobotMap.deleteOne({ _id: m._id }));
      }
    } else {
      logger.info(`Unknown WS payload: ${JSON.stringify(data)}`);
    }
  }

  async notifyRobot(robot, data) {
    //console.log(robot.id, data)
    await this.sendToRobotViaRedis(
      robot._id.toString(),
      'system:1',
      'none',
      data
    );
  }

  async isRobotConnected(robot) {
    if (!this.redisPub?.isReady) return false;

    try {
      return await this.redisPub.sIsMember('robots', robot._id.toString());
    } catch (error) {
      logger.error(`Redis robot status error: ${error}`);
      return false;
    }
  }
}

module.exports = WebsocketModule;
