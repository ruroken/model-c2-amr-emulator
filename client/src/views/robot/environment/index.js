
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useDispatch, useSelector } from "react-redux"
import { loadEnvironment, clearSelection } from '../../environment/store'
import {loadRobot} from '../store'

import { Alert, Button, Label, Input, Card, Row, Col, CardTitle, Table } from 'reactstrap'
import { Download, Upload } from 'react-feather'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"

import { toast, Bounce } from 'react-toastify'


import ConfirmDlg from './ConfirmDlg'
import SelectEnv from './SelectEnv'
import SelectMode from './SelectMode'


const { useRobotConnect, ConnState } = require('../hooks/useRobotConnect')

const InfoCart = ({ envInfo, setEnvInfo, robot, sendMessage }) => {
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmMsg, setConfirmMsg] = useState('')
  const onConfirm = useRef(null)

  const handleConfirm = () => {
    if (onConfirm.current) onConfirm.current()
  }

  const showConfirmDlg = (msg, onConfirmFunc) => {
    setConfirmMsg(msg)
    onConfirm.current = onConfirmFunc
    setShowConfirm(true)
  }

  const [showSelectEnv, setShowSelectEnv] = useState(false)
  const [cmdLine, setCmdLine] = useState('')
  const statusMessage = useRef("Waiting response from robot...")
  const [waypoint, setWaypoint] = useState('')

  const store = useSelector(state => state.environments)
  const dispatch = useDispatch()

  useEffect(() => {
    if (!envInfo?.environment) return

    dispatch(loadEnvironment(envInfo.environment))
    return (() => dispatch(clearSelection()))
  }, [dispatch, envInfo])

  if (envInfo) statusMessage.current = null
  if (statusMessage.current) {
    return (
      <Table>
        <tbody>
          <tr>
            <td>{statusMessage.current}</td>
            <td><LoadingSpinner /></td>
          </tr>
        </tbody>
      </Table>
    )
  }

  const environment = store.selectedEnvironment
  const setRobotEnvironment = (env) => {
    const msg = { type: 'setEnv' }
    if (env) {
      statusMessage.current = 'Assigning Robot Environment...'
      msg.value = {environment: env.id, environment_name: env.name}
    } else {
      statusMessage.current = 'Resetting Robot Environment...'
    }
    sendMessage(msg)
    setEnvInfo(null)
  }

  const runCmdOnRobot = (cmdLine) => {
    //const msg = { type: 'runProcess', value: {cmd: 'lsq', type: 'script'}}
    const msg = { type: 'runProcess', value: cmdLine}
    statusMessage.current = 'Running CMD...'
    sendMessage(msg)
    setCmdLine('')
  }

  const navigateCmdOnRobot = (waypoint) => {
    //const msg = { type: 'runProcess', value: {cmd: 'lsq', type: 'script'}}
    const msg = { type: 'navigateToWaypoint', value: parseInt(waypoint)}
    console.log(msg)
    statusMessage.current = 'Navigateing ...'
    sendMessage(msg)
    setWaypoint('')
  }

  const resetEnv = () => {
    showConfirmDlg('Reset Robot Environment?', () => setRobotEnvironment())
  }

  const runCmd = (cmdLine) => {
    showConfirmDlg(`Run '${cmdLine}' on Robot?`, () => runCmdOnRobot(cmdLine))
  }
  const navigateCmd = (waypoint) => {
    showConfirmDlg(`Navigate to '${waypoint}'?`, () => navigateCmdOnRobot(waypoint))
  }

  return (
    <div>
      <Table responsive>
        <tbody><tr>
        <td>Environment:</td>
            {
              !envInfo.environment ? (
                <>
                  <td>N/A</td>
                  <td>
                    <Button onClick={() => setShowSelectEnv(true)} className='mb-50 me-75 float-right' color='primary' size='sm'>
                      {/* <LinkIcon size={15} /> */}
                      Assign
                    </Button>
                  </td>
                </>
              ) : store.loading ? (
                <td>Loading...</td>
              ) : environment ? (
                <>
                  <td>
                    <Link className="me-2" to={`/environment/${environment._id}`}>{environment.name}</Link>
                  </td>
                  <td>
                    <Button onClick={() => resetEnv()} className='mb-50 me-75 float-right' color='primary' size='sm'>
                      Reset
                    </Button>
                  </td>
                </>
              ) : (
                <>
                  <td>
                    <span className="text-center text-danger me-2">{envInfo.environment}</span>
                  </td>
                  <td>
                    <Button onClick={() => resetEnv()} className='mb-50 me-75 float-right' color='primary' size='sm'>
                      Reset
                    </Button>
                  </td>
                </>
              )
            }
        </tr>
        <tr><td>Run CMD</td>
          <>
            <td><Input id='cmdline' value={cmdLine} onChange={(e) => setCmdLine(e.target.value)}/></td>
            <td>
              <Button onClick={() => runCmd(cmdLine)} className='mb-50 me-75 float-right' color='primary' size='sm'>
                {/* <LinkIcon size={15} /> */}
                Run
              </Button>
            </td>
          </>
        </tr>
        <tr><td>Navigate to Waypoint</td>
          <>
            <td><Input id='waypoint' value={waypoint} onChange={(e) => setWaypoint(e.target.value)}/></td>
            <td>
              <Button onClick={() => navigateCmd(waypoint)} className='mb-50 me-75 float-right' color='primary' size='sm'>
                {/* <LinkIcon size={15} /> */}
                GO
              </Button>
            </td>
          </>
        </tr>
        </tbody>
      </Table>
      <ConfirmDlg show={showConfirm} setShow={setShowConfirm} msg={confirmMsg} handleConfirm={handleConfirm} />
      <SelectEnv show={showSelectEnv} setShow={setShowSelectEnv} robot={robot} setEnvironment={setRobotEnvironment} />
    </div>
  )
}

const Info = ({ envInfo, setEnvInfo, robot, sendMessage }) => {

  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmMsg, setConfirmMsg] = useState('')
  const onConfirm = useRef(null)

  const handleConfirm = () => {
    if (onConfirm.current) onConfirm.current()
  }

  const showConfirmDlg = (msg, onConfirmFunc) => {
    setConfirmMsg(msg)
    onConfirm.current = onConfirmFunc
    setShowConfirm(true)
  }

  const [showSelectEnv, setShowSelectEnv] = useState(false)
  const [showSelectMode, setShowSelectMode] = useState(false)
  const statusMessage = useRef("Waiting response from robot...")

  const store = useSelector(state => state.environments)
  const dispatch = useDispatch()

  useEffect(() => {
    if (!envInfo?.environment) return

    dispatch(loadEnvironment(envInfo.environment))
    return (() => dispatch(clearSelection()))
  }, [dispatch, envInfo])

  if (envInfo) statusMessage.current = null
  if (statusMessage.current) {
    return (
      <Table>
        <tbody>
          <tr>
            <td>{statusMessage.current}</td>
            <td><LoadingSpinner /></td>
          </tr>
        </tbody>
      </Table>
    )
  }

  const environment = store.selectedEnvironment
  const mapping = (envInfo?.robot_mode || "").includes("mapping")
  const uploadBtnEnabled = environment && !mapping && envInfo?.have_new_map
  const downloadBtnEnabled = environment && !mapping && environment.mapFile
  const mapVersion = (mapping || envInfo?.have_new_map) ? "new" : (envInfo?.map_version || 0)

  const setRobotEnvironment = (env) => {
    const msg = { type: 'setEnv' }
    if (env) {
      statusMessage.current = 'Assigning Robot Environment...'
      msg.value = {environment: env.id, environment_name: env.name}
    } else {
      statusMessage.current = 'Resetting Robot Environment...'
    }
    sendMessage(msg)
    setEnvInfo(null)
  }

  const resetEnv = () => {
    showConfirmDlg('Reset Robot Environment?', () => setRobotEnvironment())
  }

  const setRobotMode = (mode) => {
    const msg = { type: 'setMode' }
    if (mode) msg.value = mode
    sendMessage(msg)
    statusMessage.current = 'Assigning Robot Mode...'
    setEnvInfo(null)
  }

  const uploadMap = () => {
    showConfirmDlg('Robot is about to upload a new map to cloudconnect. This can take some time. Continue?',
      () => {
        sendMessage({ type: 'uploadMap' })
        statusMessage.current = 'Robot is uploading new map to server...'
        setEnvInfo(null)
      }
    )
  }

  const downloadMap = (version) => {
    showConfirmDlg('Robot is about to download a map from cloudconnect. This can take some time. Continue?',
      () => {
        sendMessage({ type: 'downloadMap', value: version })
        statusMessage.current = 'Robot is downloading environment map from server...'
        setEnvInfo(null)
      }
    )
  }

  const downloadDetectionModel = (version) => {
    showConfirmDlg('Robot is about to download detection model from Cloud Connect. This can take some time. Continue?',
      () => {
        sendMessage({ type: 'downloadDetectionModel', value: version })
        statusMessage.current = 'Robot is downloading detection model from server...'
        setEnvInfo(null)
      }
    )
  }

  return (
    <div>
      <Table responsive>
        <tbody>
          <tr>
            <td>Environment:</td>
            {
              !envInfo.environment ? (
                <>
                  <td>N/A</td>
                  <td>
                    <Button onClick={() => setShowSelectEnv(true)} className='mb-50 me-75 float-right' color='primary' size='sm'>
                      {/* <LinkIcon size={15} /> */}
                      Assign
                    </Button>
                  </td>
                </>
              ) : store.loading ? (
                <td>Loading...</td>
              ) : environment ? (
                <>
                  <td>
                    <Link className="me-2" to={`/environment/${environment._id}`}>{environment.name}</Link>
                  </td>
                  <td>
                    <Button onClick={() => resetEnv()} className='mb-50 me-75 float-right' color='primary' size='sm'>
                      Reset
                    </Button>
                  </td>
                </>
              ) : (
                <>
                  <td>
                    <span className="text-center text-danger me-2">{envInfo.environment}</span>
                  </td>
                  <td>
                    <Button onClick={() => resetEnv()} className='mb-50 me-75 float-right' color='primary' size='sm'>
                      Reset
                    </Button>
                  </td>
                </>
              )
            }
          </tr>
          <tr>
            <td>Robot mode:</td>
            <td>{envInfo?.robot_mode || 'N/A'}</td>
            {environment &&
              <td>
                <Button onClick={() => setShowSelectMode(true)} className='mb-50 me-75 float-right' color='primary' size='sm'>
                  Change
                </Button>
              </td>
            }
          </tr>
          <tr>
            <td>Map Version:</td>
            <td> {mapVersion || 'N/A'} </td>
            <td>
              <Button className='mb-50 me-75' color='primary' size='sm' disabled={!uploadBtnEnabled} onClick={() => uploadMap()}>
                <Upload size={15} />
              </Button>
              <Button className='mb-50 me-75' color='primary' size='sm' disabled={!downloadBtnEnabled} onClick={() => downloadMap(environment.mapVersion)}>
                <Download size={15} />
              </Button>
            </td>
          </tr>
          <tr>
            <td>Detection Model Version:</td>
            <td>{envInfo?.detection_model_version || 'N/A'}</td>
            {environment?.company?.detectionModelFile &&
              <td>
                <Button onClick={() => downloadDetectionModel(environment.company.detectionModelVersion)} className='mb-50 me-75 float-right' color='primary' size='sm'>
                  <Download size={15} />
                </Button>
              </td>
            }</tr>
        </tbody>
      </Table>
      <ConfirmDlg show={showConfirm} setShow={setShowConfirm} msg={confirmMsg} handleConfirm={handleConfirm} />
      <SelectEnv show={showSelectEnv} setShow={setShowSelectEnv} robot={robot} setEnvironment={setRobotEnvironment} />
      <SelectMode show={showSelectMode} setShow={setShowSelectMode} mode={envInfo?.robot_mode} setMode={setRobotMode} />
    </div>
  )
}

const RobotEnvironment = () => {
  const { id } = useParams()

  const store = useSelector(state => state.robots)
  const dispatch = useDispatch()

  useEffect(() => {
    if (id !== store.selectedRobot?._id) {
      dispatch(loadRobot(id))
    }
  }, [dispatch])

  const [envInfo, setEnvInfo] = useState()

  const onRobotMessage = (type, value) => {
    if (type === 'envInfo') {
      setEnvInfo(value)
    } else if (type === 'errMsg') {
      toast.error(value, {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 5000,
        position: "top-center"
      })
    } else if (type === 'procResult') {
      toast.error(`Process ID on robot: ${value.pid}`, {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 5000,
        position: "top-center"
      })
    } else {
      console.error(`Unknown message from server env: ${type}`)
    }
  }

  const [connState, robot, renderRobotConnect, sendRobotConnect] = useRobotConnect(id, onRobotMessage)

  const sendMessage = (message) => {
    if (!sendRobotConnect({ robotId: id, ...message })) {
      toast.error('No connection to server', {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 2000,
        position: "top-center"
      })
    }
  }

  useEffect(() => {
    if (connState === ConnState.Connected) {
      sendMessage({ type: 'getEnvInfo' })
    }
  }, [connState])

  return store.selectedLoading ? <LoadingSpinner /> : !store.selectedRobot ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load robot information</h4>
      <div className='alert-body'>
        Robot with id: {id} can not be loaded. Check list of all Companies: <Link to='/robots'>Robots List</Link>
      </div>
    </Alert>
  ) : (
    renderRobotConnect || (
      <div className='robot-environment'>
        <CardTitle tag='h4'>Robot Management &rarr; {robot.serialNumber}</CardTitle>
        <Row>
          <Col xs='8'>
            <Card>
              { (store.selectedRobot.modelType && store.selectedRobot.modelType === 'cart') ? (
              <InfoCart envInfo={envInfo} setEnvInfo={setEnvInfo} robot={store.selectedRobot} sendMessage={sendMessage} />
              ) : (
              <Info envInfo={envInfo} setEnvInfo={setEnvInfo} robot={store.selectedRobot} sendMessage={sendMessage} />
              )}
            </Card>
          </Col>
        </Row>
      </div>
    )
  )
}

export default RobotEnvironment
