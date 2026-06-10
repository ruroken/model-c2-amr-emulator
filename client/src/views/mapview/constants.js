export const canvasObjectType = {
  TOOLTIP: 'tooltip',
  PIN: 'pin',
  IMAGE: 'image',

  KEEP_OUT: 'keepOut',
  KEEP_OUT_V2: 'keepOutV2',

  ELEVATOR: 'elevator',
  EVACUATION: 'evacuation',
  TRAFFIC: 'traffic',

  WAIT: 'wait',
  SLOPE: 'slope',
  SPEED: 'speed',
  SOUND_LIGHT: 'soundAndLight',
  DIRECTIONAL: 'directional',

  AUTO_DOOR: 'autoDoor',

  RAMP: 'ramp'
}

export const zoneColor = {
  [canvasObjectType.KEEP_OUT]: '255, 0, 0',
  [canvasObjectType.KEEP_OUT_V2]: '255, 0, 0',

  [canvasObjectType.ELEVATOR]: '230, 105, 169',
  // [canvasObjectType.ELEVATOR]: '229, 68, 229',
  [canvasObjectType.EVACUATION]: '255, 123, 0',
  [canvasObjectType.TRAFFIC]: '16, 163, 35',

  [canvasObjectType.WAIT]: '93, 173, 225',
  [canvasObjectType.SLOPE]: '67, 0, 255',
  [canvasObjectType.SPEED]: '22, 53, 255',
  [canvasObjectType.SOUND_LIGHT]: '245, 255, 66',
  [canvasObjectType.DIRECTIONAL]: '17, 209, 0',

  // [canvasObjectType.AUTO_DOOR]: '230, 42, 152'
  [canvasObjectType.AUTO_DOOR]: '230, 0, 172'

  // [canvasObjectType.RAMP]: '128, 11, 237',
}

export const trackedObjectTypes = [
  canvasObjectType.KEEP_OUT_V2,
  canvasObjectType.ELEVATOR,
  canvasObjectType.EVACUATION,
  canvasObjectType.TRAFFIC,

  canvasObjectType.WAIT,
  canvasObjectType.SLOPE,
  canvasObjectType.SPEED,
  canvasObjectType.SOUND_LIGHT,
  canvasObjectType.DIRECTIONAL,
  canvasObjectType.AUTO_DOOR
]

export const simpleDrawZoneTypes = [
  canvasObjectType.KEEP_OUT_V2,
  canvasObjectType.ELEVATOR,
  canvasObjectType.EVACUATION,

  canvasObjectType.WAIT,
  canvasObjectType.SPEED,
  canvasObjectType.SOUND_LIGHT,
  canvasObjectType.AUTO_DOOR
]

export const advancedZoneTypes = [
  canvasObjectType.ELEVATOR,
  canvasObjectType.EVACUATION,
  canvasObjectType.TRAFFIC,
  canvasObjectType.WAIT,
  canvasObjectType.SLOPE,
//  canvasObjectType.SOUND_LIGHT,
  canvasObjectType.DIRECTIONAL,
  canvasObjectType.AUTO_DOOR
]

export const convertCoordsMode = {
  METERS_TO_PIXELS: 'metersToPixels',
  PIXELS_TO_METERS: 'pixelsToMeters'
}

export const newZoneType = [
  {value: canvasObjectType.KEEP_OUT_V2, label: 'No Go zone'},
  {value: canvasObjectType.ELEVATOR, label: 'Elevator  zone'},
  {value: canvasObjectType.EVACUATION, label: 'Evacuation zone'},
  {value: canvasObjectType.TRAFFIC, label: 'Traffic zone'},
  {value: canvasObjectType.WAIT, label: 'Wait zone'},
  {value: canvasObjectType.SLOPE, label: 'Slope zone'},
  {value: canvasObjectType.SPEED, label: 'Speed zone'},
  {value: canvasObjectType.SOUND_LIGHT, label: 'Sound zone'},
  {value: canvasObjectType.DIRECTIONAL, label: 'Directional zone'},
  {value: canvasObjectType.AUTO_DOOR, label: 'Automatic Door zone'}
]

export const soundZoneOptions = [{value: 'beep', label: 'Beep'}]
export const lightZoneOptions = [{value: 'off', label: 'Off'}]

export const speedZoneOptions = [
  {value: 'extra_slow', label: 'Very slow'},
  {value: 'slow', label: 'Slow'},
  {value: 'normal', label: 'Normal'},
  {value: 'fast', label: 'Fast'}
]

export const elevatorZoneOptions = [
  {value: 'kone', label: 'Kone'},
  {value: 'mitsubishi', label: 'Mitsubishi'},
  {value: 'otis', label: 'Otis'},
  {value: 'schindler', label: 'Schindler'},
  {value: 'siemens', label: 'Siemens'},
  {value: 'tk', label: 'TK'}
]
