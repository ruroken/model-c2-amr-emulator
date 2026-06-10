// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
export const shapeOptions = [
  {label: 'Mesh', value: 'mesh' },
  {label: 'Cuboid', value: 'cuboid'},
  {label: 'Cylinder', value: 'cylinder'},
  {label: 'Sphere', value: 'sphere'}
]

export const getShapeHint = (item) => {
  if (!item) return shapeOptions[0]
  const pv = item.shapeHint || shapeOptions[0].value
  return shapeOptions.find(e => e.value === pv) || shapeOptions[0]
}
