// Copyright (C) 2020-2022 Quasi, Inc. All Rights Reserved.

const RobotMode = {
  MappingInitial: 'mapping-initial',
  Mapping: 'mapping',
  Navigation: 'navigation',
}
RobotMode.All = Object.values(RobotMode);

module.exports = { RobotMode };
