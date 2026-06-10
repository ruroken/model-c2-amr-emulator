// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const fs = require('fs')
const util = require('util')
const readDir = util.promisify(fs.readdir)
const path = require('path')

function toTitleCase (str) {
  return str.replace(/\w\S*/g, (txt) => {
    return txt.charAt(0).toUpperCase() + txt.substr(1);
  })
}


// Load seeds of all models
async function seedDatabase (removeAllDocs=true, runSaveMiddleware = true) {
  const dir = await readDir(__dirname)
  const seedFiles = dir.filter(f => f.endsWith('.seed.js'))

  for (const file of seedFiles) {
    const fileName = file.split('.seed.js')[0]
    const modelName = toTitleCase(fileName)
    console.debug( `Seeding model ${modelName}`);
    const model = require(`../models/${modelName}`);

    if (!model) throw new Error(`Cannot find Model '${modelName}'`)
    if (removeAllDocs) {
      await model.deleteMany({});
    }
    const fileContents = require(path.join(__dirname, file));
    const existIds = await model.find({ _id: { $in: fileContents.map(el => el._id)}}).select('_id');
    const filteredFileContents = fileContents.filter(el => !existIds.some(({ _id }) => _id.equals(el._id)));

    runSaveMiddleware
      ? await model.create(filteredFileContents)
      : await model.insertMany(filteredFileContents)
  }
}

exports.seedDatabase = seedDatabase
