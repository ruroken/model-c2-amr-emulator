#!/usr/bin/env node
// test.socket.js — тестирование голого WebSocket (/ws) для клиента и робота

const WebSocket = require('ws');
const args = process.argv.slice(2);

if (args.length < 3) {
  console.error(
    'Usage:\n  node test.socket.js <robot|client> <token> <robotId> [host] [port]'
  );
  process.exit(1);
}

const [role, token, robotId, host = 'localhost', port = '8082'] = args;
if (!['robot', 'client'].includes(role)) {
  console.error('First arg must be "robot" or "client"');
  process.exit(1);
}

// Собираем строку запроса
const params =
  role === 'robot'
    ? `robottoken=${encodeURIComponent(token)}&robotId=${encodeURIComponent(
        robotId
      )}`
    : `authtoken=${encodeURIComponent(token)}&robotId=${encodeURIComponent(
        robotId
      )}`;

// ** Ключевой момент **: мы подключаемся к /ws, а не к "/"
const wsUrl = `ws://${host}:${port}/ws?${params}`;

console.log(`Connecting to ${wsUrl} as ${role}…`);
const ws = new WebSocket(wsUrl);

ws.on('open', () => {
  console.log(`✅ [${role}] connected`);
  // сразу отправим тестовое сообщение
  setTimeout(() => {
    const msg =
      role === 'robot'
        ? { type: 'robotEvent', value: { hello: 'pong from robot' } }
        : { type: 'clientCommand', value: { hello: 'ping from client' } };
    ws.send(JSON.stringify(msg));
    console.log(`✉️ [${role}] sent`, msg);
  }, 500);
});

ws.on('message', (data) => {
  let msg;
  try {
    msg = JSON.parse(data);
  } catch (_) {
    msg = data;
  }
  console.log(`📨 [${role}] received`, msg);
});

ws.on('close', (code, reason) => {
  console.log(`⚠️ [${role}] disconnected (code=${code}, reason=${reason})`);
});

ws.on('error', (err) => {
  console.error(`❌ [${role}] error`, err.message);
});
