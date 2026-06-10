// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { Link } from 'react-router-dom'

import { FaBatteryEmpty, FaBatteryFull, FaBatteryHalf, FaBatteryQuarter, FaBatteryThreeQuarters } from 'react-icons/fa'
import { MdOutlineMap,  MdMap, MdNavigation, MdDeviceUnknown} from 'react-icons/md'
import { formatDate } from '@utils'

import Select, { components } from 'react-select'
import {forwardRef, useEffect, useState} from "react"
import AsyncSelect from "react-select/async"
import classnames from "classnames"
import RobotModel from '../../../services/RobotModel'

const robotModeOptions = [
  {value: 'mapping-initial', label: 'Initial Mapping', icon: MdOutlineMap},
  {value: 'mapping', label: 'Mapping', icon: MdMap},
  {value: 'navigation', label: 'Navigation', icon: MdNavigation}
]

function getModeIcon(mode) {
  const item = robotModeOptions.filter(i => i.value === mode)[0]
  return item ? item.icon : MdDeviceUnknown
}

export const RobotMiniView = ({ robot, noLink }) => {
  let Icon = FaBatteryEmpty
  const charge = robot.status?.battery ? robot.status?.battery.toFixed(2) * 1 : 0
  if (charge > 90) Icon = FaBatteryFull
  else if (charge > 70) Icon = FaBatteryThreeQuarters
  else if (charge > 45) Icon = FaBatteryHalf
  else if (charge > 20) Icon = FaBatteryQuarter
  const IconMode = getModeIcon(robot.mode)
  return (
    <div className='d-flex flex-column'>
      <span className='fw-bolder'>
      {noLink ?  robot.serialNumber : <Link to={`/robot/${robot._id}`}>{robot.serialNumber}</Link> }
      </span>
      <div className='d-flex align-items-center' >
        <Icon className="width-31" size={20}/><>&nbsp;</><small className="width-31">{charge}%</small><>&nbsp;&nbsp;</><IconMode size={20}/>
      </div>
    </div>
  )
}

export const defaultColumns = (settings) => ([
  {
    name: 'serial number',
    sortable: true,
    sortName: 'serialNumber',
    selector: row => row.serialNumber,
    cell: row => <RobotMiniView robot={row} /> 
  },
  {
    name: 'Robot Model',
    sortable: true,
    sortName: 'modelName',
    selector: row => row.modelName//row.model?.name
  },
  {
    name: 'assembly date',
    sortable: true,
    sortName: 'assemblyDate',
    selector: row => formatDate(row.assemblyDate, settings?.dateFormat)
  }
])

const RobotModeComponent = ({ data, ...props }) => {
  const IconMode = data.icon
  return (
    <components.Option {...props}>
      <div className='d-flex align-items-center'>
        <IconMode size={20} />
        <p className='mb-0'>{data.label}</p>
      </div>
    </components.Option>
  )
}

export const ApiLevelOptions = [
  {value: 'disabled', label: 'Disabled' },
  {value: 'mobileapp', label: 'Mobile App' },
  {value: 'enabled', label: 'Enabled'}
]

export const getRobotMode = mode => robotModeOptions.filter(x => x.value === mode)[0]

export const RobotModeSelect = (props) => {
  return  (
    <Select
      options={robotModeOptions}
      components={{ Option: RobotModeComponent }}
      {...props}
    />
  )

}
// const robotModels = ['R2', 'Q3']
export const robotModelOptions = (robotModels) => (robotModels.map(v => ({value: v._id, label: v.name})))
export const getRobotModel = ({modelId = '', list = []}) => {
  const filteredList = list.filter(x => x.value === modelId)
  return filteredList.length > 0 ? filteredList[0] : {value: '', label: ''}
}

export const RobotModelSelect = forwardRef((props, ref) => {
  return <Select
    ref={ref}
    {...props}
  />
})

export const RobotModelMultiSelect = forwardRef((props, ref) => {
  const {invalid, className, onChange, value = false, ...rest} = props

  return (
      <Select
          ref={ref}
          {...rest}
          className={classnames({
            [className]: className,
            'is-invalid': invalid
          })}
          value={value}
          key={`__robot_select_for__models`}
          defaultOptions
          closeMenuOnSelect={false}
          isMulti
          onChange={onChange}
          styles={{
            multiValue: (provided, state) => {
              const backgroundColor = '#7367f0 !important'

              return { ...provided, backgroundColor }
            },
            multiValueLabel: (provided, state) => {
              const color = '#ffffff !important'

              return { ...provided, color }
            },
            multiValueRemove: (provided, state) => {
              const color = '#ffffff !important'

              return { ...provided, color }
            }
          }}
      />
  )
})
