// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {Link} from "react-router-dom"
import {Button} from "reactstrap"
import { FaRobot, FaShareAlt, FaChargingStation, FaShareAltSquare, FaRegFile } from "react-icons/fa"
import { GiMovementSensor } from "react-icons/gi"
import { Shield, Map, MapPin, Box } from 'react-feather'

const blocks = [
  {
    name: 'charging',
    title: 'Charging',
    icon: FaChargingStation,
    color: 'dash-charging'
  },
  {
    name: 'environments',
    title: 'Environments',
    icon: Map,
    color: 'dash-environment'
  },
  {
    name: 'movementChunks',
    title: 'Movements',
    icon: GiMovementSensor,
    color: 'dash-movement'
  },
  {
    name: 'robots',
    title: 'Robots',
    icon: FaRobot,
    color: 'dash-robot'
  },
  {
    name: 'taskTemplates',
    title: 'Templates',
    icon: FaShareAltSquare,
    color: 'dash-template'
  },
  {
    name: 'tasks',
    title: 'Tasks',
    icon: FaShareAlt,
    color: 'dash-task'
  },
  {
    name: 'workspaces',
    title: 'Workspaces',
    icon: MapPin,
    color: 'dash-workspace'
  },
  {
    name: 'reports',
    title: 'Reports',
    icon: FaRegFile,
    color: 'dash-report'
  },
  {
    name: 'audits',
    title: 'Audits',
    icon: Shield,
    color: 'dash-audit'
  }
]

const ItemBlock = ({ data, linkPath = ''}) => {
  const button = blocks.filter(block => block.name === data.name)[0]
  const SpecificIcon = button.icon
  return (
    <Link to={linkPath}>
      <Button
          className={`${button.color} d-flex align-items-center flex-column justify-content-center position-relative overflow-hidden`}
          style={{width: 190, height: 73.5, padding: 14}}>
        <div className='d-flex align-items-center portal-button'>
          <SpecificIcon className="portal-button-icon" size={25}/>
          <div className="font-medium-1">
            {button.title}
          </div>
        </div>
        <div className="font-medium-5 fw-bolder">
          {data.value}
        </div>
      </Button>
    </Link>
  )
}

export default ItemBlock
