// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
require('dotenv-flow').config({ purge_dotenv: true });
const mongoURI = `${process.env.MONGO_URI}/${process.env.MONGO_DB_NAME}`;

console.log(mongoURI);
module.exports = { dbConnectionUri: mongoURI };
