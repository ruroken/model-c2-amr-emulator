
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import {Card, CardBody, Col, Button, Table } from 'reactstrap'
import { Link } from 'react-router-dom'

import { RobotMiniView, ApiLevelOptions } from '../components'
import AddEditRobot from '../components/AddEditRobot'
import EditRobotInPortal from "../components/EditRobotInPortal"
import MapButton from "../../environment/components/MapButton"
import { formatDate, formatDateTime, amIAdmin, isViewOnly } from '@utils'
import { loadRobot } from '../store'
import { IoCreateOutline } from "react-icons/io5"

const escapedNewLineToLineBreakTag = (string) => {
  return (string || '').split('\n').map((item, index) => {
    return (index === 0) ? item : [<br key={index} />, item]
  })
}

const Info = ({robot, lastWaypoint, userData, setShowEdit}) => {
  const formatUptime = (seconds) => {
    if (!seconds) return ''
    const date = new Date(0)
    date.setSeconds(seconds)
    return date.toISOString().substr(11, 8)
  }

  //console.log('robot.apiLevel:', robot.apiLevel)

  const [showGenerateBtn, setShowGenerateBtn] = useState(true)
  const [authToken, setAuthToken] = useState('')
//  const [robotConfig, setRobotConfig] = useState({})
  
  const generateToken = async () => {
      setAuthToken('')
    const url = `/api/v1/robots/${robot._id}/genAuthToken`
    axios.get(url).then((res => {
      setShowGenerateBtn(false)
      setAuthToken(res.data.token)
//      setRobotConfig({auth_token: res.data.token, })
    })).catch((err) => {
      console.error(err)
    })
  }

  useEffect(() => {
    const url = `/api/v1/robots/${robot._id}/checkAuthToken`
    axios.get(url).then((res => {
      if (res?.data) {
        setShowGenerateBtn(false)
        setAuthToken(res.data)
      }
    })).catch((err) => {
      console.error(err)
    })
  }, [])

  const downloadConfig = () => {
    const rconfig = {cloud_connect: {
      auth_token: authToken,
      environment: robot.environment?._id,
      environment_name: robot.environment?.name,
      company_name: robot.company?.name,
      robot: robot._id,
      robot_name: robot.name,
      robot_sn: robot.serialNumber,
      robot_model: (robot.modelName ? robot.modelName.split(" ")[0].toLowerCase() : null),
      api_level: robot.apiLevel,
      url: window.location.origin
    }}
    //console.log(rconfig, robot)
    const text = JSON.stringify(rconfig)
    //console.log(text)
    const hiddenLink = document.createElement('a')
    hiddenLink.setAttribute('href', `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`)
    hiddenLink.setAttribute('download', 'robot_config.json')

    hiddenLink.style.display = 'none'
    document.body.appendChild(hiddenLink)
    hiddenLink.click()
    document.body.removeChild(hiddenLink)
  }

  return (
    <Table responsive>
      <tbody>
        <tr>
          <td>Name:</td>
          <td className='d-flex align-items-center gap-1'>
            {robot.name}
            {userData.role === 'user' && (
              <IoCreateOutline size={23} className='cursor-pointer' title="Edit" onClick={() => setShowEdit(true)}/>
            )}
          </td>
        </tr>
        <tr>
          <td>Model:</td>
          <td>{robot.model?.name}</td>
        </tr>
        <tr>
          <td>Serial Number:</td>
          <td><RobotMiniView robot={robot} noLink /></td>
        </tr>
        { robot?.model?.type === 'cart' && (
            <tr>
          <td>Q.AI Version:</td>
          <td>
            <span className='fw-bold'>{robot.status?.software_version || '1.5.0'}</span>
          </td>
        </tr>
        )}
        <tr>
          <td>API Level:</td>
          <td>
            <span className='fw-bold'>{ApiLevelOptions.find(v => v.value === robot?.apiLevel)?.label || ApiLevelOptions[0].label}</span>
          </td>
        </tr>
        <tr>
          <td className='pe-2'>Assembly Date:</td>
          <td>
            <span className='fw-bold'>{formatDate(robot.assemblyDate, userData.settings?.dateFormat)}</span>
          </td>
        </tr>
        <tr>
          <td >Company:</td>
          <td>{ robot.company && <Link to={`/company/${robot.company._id}`}>{robot.company.name}</Link> } </td>
        </tr>
        <tr>
          <td >Environment:</td>
          <td>{ robot.environment && <Link to={`/environment/${robot.environment._id}`}>{robot.environment.name}</Link>}</td>
        </tr>

        {amIAdmin() && <tr>
          <td >Comments:</td>
          <td><p>{escapedNewLineToLineBreakTag(robot.comments)}</p></td>
        </tr>}

        {robot.currentTask && (
            <tr>
              <td >Current Task:</td>
              <td>{ robot.currentTask && <Link to={`/task/${robot.currentTask._id}`}>{robot.currentTask.name}</Link> }</td>
            </tr>
        )}

        {robot.preferredChargingStation && (
            <tr>
              <td>Preferred Charging</td>
              <td><Link to={`/stations/${robot.preferredChargingStation?._id}`}>{robot.preferredChargingStation?.serialNumber}</Link></td>
            </tr>
        )}
        {robot.softwareUpdate && (
            <tr>
              <td>Specific Software Update</td>
              <td><span className='fw-bold'>{robot.softwareUpdate?.version}</span></td>
            </tr>
        )}
        {robot.lockPin && (
            <tr>
              <td>Lock Pin</td>
              <td><span className='fw-bold'>{robot.lockPin}</span></td>
            </tr>
        )}

        <tr>
          <td>Uptime:</td>
          <td><span className='fw-bold'>{formatUptime(robot.status?.uptime)}</span></td>
        </tr>
        <tr>
          <td>Last Seen:</td>
          <td><span className='fw-bold'>{formatDateTime(robot.lastSeen, userData.settings?.dateFormat, userData.settings?.timeFormat)}</span></td>
        </tr>
        {lastWaypoint && (
            <tr>
              <td>Last Waypoint:</td>
              <td><span className='fw-bold'>{lastWaypoint}</span></td>
            </tr>
        )}
        {amIAdmin() && <tr>
          <td>Auth Token:</td>
          <td>
            {showGenerateBtn ? (
              <Button className='mb-50 me-75' size='sm' color='primary' id='genBtn' onClick={generateToken} disabled={isViewOnly()}>
                Generate
              </Button>
                ) : (
                <Button className='mb-50 me-75' size='sm' color='primary' id='genBtn' onClick={downloadConfig} disabled={isViewOnly()}>
                  Download Config
                </Button>
                  )}
          </td>
        </tr>}
      </tbody>
    </Table>
  )
}

const RobotInfo = ({store, lastWaypoint}) => {
  const robot = store.selectedRobot
  const [showAddEdit, setShowAddEdit] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const isTheRobotTypeACart = robot?.modelType && robot?.modelType === 'cart'
  const { userData } = useSelector(state => state.auth)
  const {maps} = useSelector(state => state.mapview)
  // const showManage = amIAdmin() && !isTheRobotTypeACart
  //const isTheRobotTypeACart = false
  const showManage = amIAdmin()
  const dispatch = useDispatch()

  
  return robot !== null ? (
    <Card className="mb-0">
      <CardBody>
      <Col className='p-0 mt-xl-0'>
        <Info lastWaypoint={lastWaypoint} robot={robot} userData={userData} setShowEdit={setShowEdit} />
      </Col>
      </CardBody>
      <div className='d-flex justify-content-center align-items-center pt-0 pb-2'>
        {amIAdmin() && <Button className='me-75' color='primary' onClick={() => setShowAddEdit(true)} disabled={isViewOnly()}>
          Edit
        </Button>}

        {showManage && <Button className='me-75' color='primary' tag={Link} to={`/robot/${robot._id}/environment`} disabled={isViewOnly()}>
          Manage
        </Button>}
        
        {!isTheRobotTypeACart && <Button className='me-75' color='primary' tag={Link} to={`/robot/${robot._id}/manualcontrol`} disabled={isViewOnly()}>
          Manual Control
        </Button>}

        <MapButton env={robot.environment} robot={robot} pathname={`/robot/${robot._id}/mapview`} wrapButton={true} disabled={isViewOnly() || maps.length === 0}/>
      </div>
      
      <AddEditRobot
        show={showAddEdit}
        robotData={robot}
        setShow={(val) => {
          setShowAddEdit(val)
          if (!val && robot?._id) dispatch(loadRobot(robot._id))
        }}
        store={store}
      />

      <EditRobotInPortal
        show={showEdit}
        robotData={robot}
        setShow={(val) => {
          setShowEdit(val)
          if (!val && robot?._id) dispatch(loadRobot(robot._id))
        }}
        store={store}
      />
      </Card>
  ) : null
}

export default RobotInfo
