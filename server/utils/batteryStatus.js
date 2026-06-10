const BatteryStatus = {
  UNKNOWN: 'UNKNOWN',
  CHARGING: 'CHARGING',
  DISCHARGING: 'DISCHARGING',
  NOT_CHARGING: 'NOT_CHARGING',
  FULL: 'FULL'
}

BatteryStatus.All = Object.values(BatteryStatus);

module.exports = { BatteryStatus };
