const fs = require('fs')
const { exec } = require("child_process");

console.log('Incrementing build number...')

exec("git show -s --format=%cd", (error, stdout, stderr) => {
  if (error) throw error;
  if (stderr) throw stderr;

  let d = new Date(stdout);
  exec("git rev-parse --short HEAD", (error, stdout, stderr) => {
    if (error) throw error;
    if (stderr) throw stderr;
    let id = stdout.replace(/(\r\n|\n|\r)/gm, "");

    let metadata = {buildRevision: id, buildDate: d};
    fs.writeFile('src/metadata.json', JSON.stringify(metadata), function(err) {
        if (err) throw err
        console.log(`Current build number: ${metadata.buildRevision} ${metadata.buildDate}`)
    })
  });
});
// fs.readFile('src/metadata.json', function(err, content) {
//     if (err) throw err
//     const metadata = JSON.parse(content)
//     metadata.buildRevision = metadata.buildRevision + 1
//     metadata.buildDate = new Date()
//     fs.writeFile('src/metadata.json', JSON.stringify(metadata), function(err) {
//         if (err) throw err
//         console.log(`Current build number: ${metadata.buildRevision} ${metadata.buildDate}`)
//     })
// })
