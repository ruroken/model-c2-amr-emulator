// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
const IntervalStatuses = {
  Active: 'active',
  Finished: 'finished',
}

const IntervalType = {
  Days: 'Days',
  Distance: 'Distance Traveled',
  Tasks: 'Tasks Completed',
  Charging: 'Charging Events',
}
IntervalType.All = Object.values(IntervalType);

module.exports = { IntervalType, IntervalStatuses };
