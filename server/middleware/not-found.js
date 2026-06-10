// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const notFound = (req, res) => res.status(404).send('Route does not exist')

module.exports = notFound
