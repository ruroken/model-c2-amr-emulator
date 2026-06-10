require('dotenv').config();
const http = require('http');
const url = require('url');
const { Server: SocketIOServer } = require('socket.io');
const { WebSocketServer: RawWSServer } = require('ws');
const { createClient } = require('redis');
const { createAdapter } = require('@socket.io/redis-adapter');
const { verifyAccessToken } = require('../utils/jwtCookies');
const User = require('../models/User');
const Robot = require('../models/Robot');
const RobotMapModel = require('../models/RobotMap');
const Task = require('../models/Task');
const Versions = require('compare-versions');
const robot_actions = require('./robot_actions');
const {
  updateMapWaypoints,
  getRobotMap,
  getRobotMaps,
} = require('../controllers/robotMaps');
const logger = require('../logger');

// In-memory map: robotId → { ws: clientSocket, rws: robotSocket }
const robotMap = new Map();
let io;
let rawWss;

async function websocketsInit(server) {
  if (io) return;

  io = new SocketIOServer(server, {
    path: '/ws',
    cors: { origin: '*' },
  });
  const pub = createClient({ url: process.env.REDIS_URL });
  const sub = pub.duplicate();
  await pub.connect();
  await sub.connect();
  io.adapter(createAdapter(pub, sub));

  io.use(socketIoAuth);
  io.on('connection', socketIoOnConnection);

  rawWss = new RawWSServer({ noServer: true });
  rawWss.on('connection', rawOnConnection);

  server.on('upgrade', (req, sock, head) => {
    const { pathname, query } = url.parse(req.url, true);

    if (pathname === '/') {
      return rawWss.handleUpgrade(req, sock, head, (ws) => {
        rawHandleUpgrade(ws, query, req);
      });
    }

    if (pathname === '/ws') {
      return io.engine.handleUpgrade(req, sock, head, (ws) => {
        io.engine.emit('connection', ws, req);
      });
    }

    sock.destroy();
  });
}

// -------------------------------------------
// Legacy handleUpgrade logic
// -------------------------------------------
async function rawHandleUpgrade(ws, query, req) {
  let token = query['authtoken'];
  if (token) {
    let user = null;
    try {
      const payload = await verifyAccessToken(token);
      user = await User.findById(payload.sub).select(
        '-password -__v -resetPasswordToken -resetPasswordExpires -refreshToken'
      );
    } catch (e) {
      logger.error({ message: `User Token error: ${e}`, color: 'red' });
    }
    if (!user) {
      ws._socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      ws._socket.destroy();
      return;
    }
    ws.role = 'client';
    ws.user = user;
    ws.robotId = query['robotId'];
    rawWss.emit('connection', ws, req);
    return;
  }

  token = query['robottoken'];
  if (token) {
    try {
      const { robotId } = await verifyAccessToken(token);
      const robot = await Robot.findById(robotId).populate([
        { path: 'company', select: '_id name' },
        { path: 'environment', select: '_id name' },
      ]);
      if (robot && robot.authToken === token) {
        ws.role = 'robot';
        ws.robot = robot;
        ws.robotId = robotId;
        rawWss.emit('connection', ws, req);
        return;
      }
    } catch (e) {
      logger.error({ message: `Robot Token error: ${e}`, color: 'red' });
    }
  }

  ws._socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
  ws._socket.destroy();
}

// -------------------------------------------
// Socket.IO auth + handlers
// -------------------------------------------
async function socketIoAuth(socket, next) {
  const { authtoken, robottoken, robotId } = socket.handshake.query;
  try {
    if (authtoken) {
      const payload = await verifyAccessToken(authtoken);
      const user = await User.findById(payload.sub).select('-password -__v');
      if (!user) throw new Error('User not found');
      socket.role = 'client';
      socket.user = user;
      socket.robotId = robotId;
      return next();
    }
    if (robottoken) {
      const { robotId: id } = await verifyAccessToken(robottoken);
      const robot = await Robot.findById(id).populate([
        'company',
        'environment',
      ]);
      if (!robot || robot.authToken !== robottoken)
        throw new Error('Robot not authorized');
      socket.role = 'robot';
      socket.robot = robot;
      socket.robotId = id;
      return next();
    }
    throw new Error('No token provided');
  } catch (err) {
    logger.error(`Socket.IO auth error: ${err.message}`);
    return next(new Error('Unauthorized'));
  }
}

async function socketIoOnConnection(socket) {
  const { role, robotId } = socket;
  console.log(
    `⚡ [PID ${process.pid}] New ${role} connected to robot:${robotId}`
  );
  const room = `${role}:${robotId}`;
  socket.join(room);
  logger.info(`${role} connected to ${room}`);

  if (role === 'client') onClientConnect(socket);
  if (role === 'robot') await onRobotConnect(socket);

  socket.on('message', (msg) => {
    if (role === 'client') messageFromWebClient(msg, socket);
    if (role === 'robot') messageFromRobot(msg, socket);
  });

  socket.on('disconnect', () => {
    logger.info(`${role} disconnected from ${room}`);
    if (role === 'client') onClientDisconnect(socket);
    if (role === 'robot') onRobotDisconnect(socket);
  });
}

// -------------------------------------------
// Raw WS onConnection for legacy
// -------------------------------------------
function rawOnConnection(ws, req) {
  // Вы можете вызывать onClientConnect(ws) или onRobotConnect(ws)
  if (ws.role === 'client') onClientConnect(ws);
  if (ws.role === 'robot') onRobotConnect(ws);

  ws.on('message', (data) => {
    if (ws.role === 'client') messageFromWebClient(data, ws);
    if (ws.role === 'robot') messageFromRobot(data, ws);
  });

  ws.on('close', () => {
    if (ws.role === 'client') onClientDisconnect(ws);
    if (ws.role === 'robot') onRobotDisconnect(ws);
  });
}

function onClientConnect(ws) {
  const rid = ws.robotId;
  const e = robotMap.get(rid);
  if (!e) {
    ws.send(
      JSON.stringify({ type: 'controlRefused', value: 'Robot not connected' })
    );
    ws.disconnect(true);
    return;
  }
  if (e.ws && e.ws.id !== ws.id) {
    e.ws.send(
      JSON.stringify({
        type: 'controlRefused',
        value: `User "${e.ws.user.username}" seized control`,
      })
    );
    e.ws.disconnect(true);
  }
  e.ws = ws;
  e.rws.send(JSON.stringify({ type: 'manualControl', value: true }));
}

function onClientDisconnect(ws) {
  const rid = ws.robotId;
  const e = robotMap.get(rid);
  if (e && e.ws && e.ws.id === ws.id) {
    e.ws = null;
    if (e.rws)
      e.rws.send(JSON.stringify({ type: 'manualControl', value: false }));
    else robotMap.delete(rid);
  }
}

async function onRobotConnect(rws) {
  const rid = rws.robotId;
  let e = robotMap.get(rid);
  if (!e) {
    e = { ws: null, rws };
    robotMap.set(rid, e);
  } else {
    e.rws = rws;
  }

  // Send environment
  const robotenv = {
    environment: rws.robot.environment?._id,
    environment_name: rws.robot.environment?.name,
    company_name: rws.robot.company?.name,
    robot_name: rws.robot.name,
    robot_sn: rws.robot.serialNumber,
    robot: rid,
    api_level: rws.robot.apiLevel,
  };
  if (rws.robot.modelName)
    robotenv.robot_model = rws.robot.modelName.split(' ')[0].toLowerCase();
  rws.send(JSON.stringify({ type: 'setEnv', value: robotenv }));

  const tc = await rws.robot.countAssignedTasks();
  if (tc > 0)
    rws.send(JSON.stringify({ type: 'numberAssignedTasks', value: tc }));
  else if (e.ws)
    rws.send(JSON.stringify({ type: 'manualControl', value: true }));

  // Send map zones
  const mapData = await getRobotMap({
    robotId: rid,
    robotMapId: rws.robot.activeRobotMap,
  });
  let zones = mapData?.zones || [];
  if (
    Versions.compareVersions(
      rws.robot.status?.software_version || '1.0.0',
      '3.0.0'
    ) < 0
  ) {
    zones = zones
      .filter((z) => ['keepOut', 'keepOutV2'].includes(z.type))
      .map((z) =>
        z.coords.map((k) => ({
          x: Number.isInteger(k.x) ? k.x + 1e-8 : k.x,
          y: Number.isInteger(k.y) ? k.y + 1e-8 : k.y,
          _id: k._id,
        }))
      );
  }
  rws.send(JSON.stringify({ type: 'setKeepoutZones', value: zones }));
}

function onRobotDisconnect(rws) {
  const rid = rws.robotId;
  const e = robotMap.get(rid);
  if (e) {
    if (e.ws) {
      e.ws.send(
        JSON.stringify({ type: 'controlRefused', value: 'Robot not connected' })
      );
      e.ws.disconnect(true);
    }
    robotMap.delete(rid);
  }
}

function processRequestControl(ws) {
  const rid = ws.robotId;
  let e = robotMap.get(rid);
  if (!e) {
    e = { ws: ws };
    robotMap.set(rid, e);
  }
  if (e.ws && e.ws.id !== ws.id) {
    ws.send(
      JSON.stringify({
        type: 'controlRefused',
        value: `User "${e.ws.user.username}" already has manual control`,
      })
    );
    return;
  }
  e.ws = ws;
  if (e.rws) e.rws.send(JSON.stringify({ type: 'manualControl', value: true }));
  else
    ws.send(
      JSON.stringify({ type: 'controlRefused', value: 'Robot not connected' })
    );
}

function preprocessClientMsg(json, ws) {
  if (json.type === 'action') {
    const value = json.value.trim();
    if (value.startsWith('#')) {
      const xml = robot_actions[value];
      if (!xml) {
        const err = `Unknown action: ${value}`;
        logger.error(err);
        ws.send(JSON.stringify({ type: 'errMsg', value: err }));
        return false;
      }
      json.value = xml;
    }
  }
  return true;
}

function messageFromWebClient(message, ws) {
  let data;
  try {
    data = JSON.parse(message.toString());
  } catch (e) {
    logger.error(`Failed to parse JSON from client: ${message}`);
    return;
  }

  if (data.type === 'requestControl') {
    processRequestControl(ws);
    return;
  }
  if (!preprocessClientMsg(data, ws)) return;

  const e = robotMap.get(ws.robotId);
  if (ws.id !== e?.ws?.id) {
    ws.send(
      JSON.stringify({
        type: 'errMsg',
        value: `User "${e.ws.user.username}" already has manual control`,
      })
    );
    return;
  }
  if (e.rws) e.rws.send(JSON.stringify(data));
  else
    ws.send(JSON.stringify({ type: 'errMsg', value: 'Robot not connected' }));
}

async function messageFromRobot(message, rws) {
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
  const e = robotMap.get(rws.robotId);

  if (data.robotStatus) {
    e?.ws?.send(
      JSON.stringify({ type: 'robotStatus', value: data.robotStatus })
    );
    await robot.updateStatus(data.robotStatus);
    const tc = await robot.countAssignedTasks();
    if (tc > 0)
      rws.send(JSON.stringify({ type: 'numberAssignedTasks', value: tc }));
  } else if (data.taskUpdate) {
    if (!data.taskUpdate.taskId) return;
    const ctask = await Task.findById(data.taskUpdate.taskId);
    if (ctask) ctask.updateStatus(data.taskUpdate, robot);
  } else if (data.clientMsg) {
    e?.ws?.send(JSON.stringify(data.clientMsg));
  } else if (data.imageAnnotate) {
    await robot.annotateSnapshot(data.imageAnnotate);
  } else if (data.diagnosticMsg) {
    await robot.updateDiagnostic(data.diagnosticMsg);
  } else if (data.navigationResult) {
    e?.ws?.send(
      JSON.stringify({ type: 'navigationResult', value: data.navigationResult })
    );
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
    const allmaps = await getRobotMaps(robot._id);
    const removed = allmaps.filter(
      (m) => !data.allMaps.maps.find((cm) => cm.uuid === m.mapUUID)
    );
    if (removed.length) {
      if (removed.find((m) => m._id.equals(robot.activeRobotMap))) {
        const am = allmaps.find((m) => m.mapUUID === data.allMaps.activeMapId);
        if (am) {
          robot.activeRobotMap = am._id;
          await robot.save();
        }
      }
      removed.forEach(
        async (m) => await RobotMapModel.deleteOne({ _id: m._id })
      );
    }
  } else {
    logger.info(`Unknown WS payload: ${JSON.stringify(data)}`);
  }
}

function websocketNotifyRobot(robot, data) {
  const e = robotMap.get(robot.id);
  if (e?.rws) e.rws.send(JSON.stringify(data));
}

function websocketIsRobotConnected(robot) {
  const e = robotMap.get(robot.id);
  return e?.rws != null;
}

module.exports = {
  websocketsInit,
  websocketNotifyRobot,
  websocketIsRobotConnected,
};
