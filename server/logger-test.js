const fs = require('fs');
const readline = require('readline');

async function loggerTest(filePath) {
  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let lineNo = 0;
  for await (const line of rl) {
    lineNo++;
    if (!line.trim()) continue;
    try {
      JSON.parse(line);
    } catch (err) {
      console.error(`❌ Error at line ${lineNo}: ${err.message}`);
      console.error(`   ${line}`);
      rl.close();
      stream.destroy();
      return;
    }
  }
  console.log('✅ All lines are valid.');
}

// Запуск
const LOG_FILE = 'logs/main.log';

loggerTest(LOG_FILE).catch(console.error);
