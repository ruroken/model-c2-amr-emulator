// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const { createLogger, transports, format } = require('winston');
const chalk = require('chalk');
const { File } = require('winston/lib/winston/transports');
const fs = require('fs');
const readline = require('readline');

const { printf } = format;

const myConsoleFormat = printf(({ message, statusCode = '', color = '' }) => {
  const formattedMessage = color ? `${chalk[color](message)}` : message;
  const formattedStatusCode = statusCode ? `[${statusCode}] ` : '';

  return `${formattedStatusCode}${formattedMessage}`;
});

class SafeFileTransport extends File {
  query(options, callback) {
    const filePath = this.dirname
      ? require('path').join(this.dirname, this.filename)
      : this.filename;

    const entries = [];
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      if (!line.trim()) return;
      try {
        entries.push(JSON.parse(line));
      } catch (_err) {
        entries.push({
          message: 'Not a JSON string. Skipped....',
          color: 'red',
          level: 'info',
        });
      }
    });

    rl.once('close', () => {
      if (options.order === 'desc') entries.reverse();
      const start = options.start || 0;
      const limit = options.limit != null ? options.limit : entries.length;
      const slice = entries.slice(start, start + limit);

      callback(null, { total: entries.length, results: slice });
    });

    rl.once('error', (err) => callback(err));
  }
}

const LOGGER_DIR = process.env.LOGGER_DIR || 'logs/';
const logger = createLogger({
  format: format.combine(format.timestamp(), format.json()),
  transports: [
    new transports.Console({
      format: myConsoleFormat,
    }),
    // new transports.File({
    //   filename: 'main.log',
    //   dirname: LOGGER_DIR,
    // }),
    new SafeFileTransport({
      filename: 'main.log',
      dirname: process.env.LOGGER_DIR || 'logs',
      format: format.combine(format.timestamp(), format.json()),
    }),
  ],
});

module.exports = logger;
