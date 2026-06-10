// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const mongoose = require('mongoose')
const chalk = require("chalk");

const connectDB = (url) => {
   console.log(chalk.yellow(`connecting to ${url}`));
   return mongoose.connect(url, {
//    useNewUrlParser: true,
//    useCreateIndex: true,
//    useFindAndModify: false,
//    useUnifiedTopology: true,
  })
}

module.exports = connectDB