
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link } from 'react-router-dom'

import useJwt from '@src/auth/jwt/useJwt'
import {loadRobot} from '../store'
import {fetchMaps} from "../../mapview/store"

import { Alert, Button } from 'reactstrap'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"

export const ConnState = {
  LoadingRobot: 'LoadingRobot',
  FailedToLoadRobot: 'FailedToLoadRobot',
  WaitingToReconnect: 'WaitingToReconnect',
  ConnectingToServer: 'ConnectingToServer',
  RequestingControl: 'RequestingControl',
  ControlRefused: 'ControlRefused',
  Connected: 'Connected'
}

export const useRobotConnect = (robotId, onRobotMessage) => {
  const [connState, setConnState] = useState(ConnState.LoadingRobot)

  const store = useSelector(state => state.robots)
  const dispatch = useDispatch()

  const socket = useRef(null)
  const [waitingToReconnect, setWaitingToReconnect] = useState(null)
  const [waitingForControl, setWaitingForControl] = useState(null)
  const [controlRefusedMsg, setControlRefusedMsg] = useState(null)

  const sendMessage = (message) => {
    if (socket.current?.readyState !== WebSocket.OPEN) {
      return false
    } else {
      socket.current.send(JSON.stringify(message))
      return true
    }
  }

  useEffect(() => {
    if (store.selectedLoading) {
      if (!waitingToReconnect) {
        setWaitingToReconnect(true)
        setTimeout(() => setWaitingToReconnect(null), 500)
      }
      return
    }

    if (!store.selectedRobot) {
      setConnState(ConnState.FailedToLoadRobot)
      return
    }

    if (waitingToReconnect) return

    if (!socket.current) {
      const ws = new WebSocket(`${process.env.REACT_APP_WEBSOCKET_URI}?authtoken=${useJwt.getToken()}&robotId=${robotId}`)
      socket.current = ws

      ws.onopen = (event) => {
        console.log('Connected to WS Server', robotId)
        setWaitingForControl(true)
        setConnState(ConnState.RequestingControl)
      }

      ws.onerror = (event) => {
        console.error(event)
        setConnState(ConnState.LoadingRobot)
        dispatch(loadRobot(robotId)) // to refresh auth token
      }

      ws.onclose = (event) => {
        if (socket.current) {
          console.log('WS closed by server')
        } else {
          // Cleanup initiated from app side, can return here, to not attempt a reconnect
          console.log('ws closed by component unmount')
          return
        }

        socket.current = null

        if (connState === ConnState.ControlRefused) return

        setWaitingToReconnect(true)
        setTimeout(() => setWaitingToReconnect(null), 5000)
        setConnState(ConnState.WaitingToReconnect)
      }

      ws.onmessage = ({ data }) => {
        let msg
        try {
          msg = JSON.parse(data)
        } catch (e) {
          console.error(`Failed to parse JSON: ${data}`)
          return
        }
        if (msg.type === 'controlGranted') {
          console.log('Manual Control Granted')
          setWaitingForControl(null)
          setControlRefusedMsg(null)
          setConnState(ConnState.Connected)
        } else if (msg.type === 'controlRefused') {
          setWaitingForControl(null)
          setControlRefusedMsg(msg.value || 'Manual Control Refused')
          setConnState(ConnState.ControlRefused)
          setWaitingToReconnect(true)
          ws.close()
        } else {
          onRobotMessage(msg.type, msg.value)
        }
      }

      setWaitingForControl(null)
      setConnState(ConnState.ConnectingToServer)

      return () => {
        console.log('Cleanup')
        socket.current = null
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.close()
        }
      }
    }
  }, [waitingToReconnect, store.selectedRobot])

  useEffect(() => {
    if (!waitingForControl) {
      return
    }
    setControlRefusedMsg(null)
    setConnState(ConnState.RequestingControl)

    const intId = setInterval(function () {
      sendMessage({ robotId, type: 'requestControl', value: true })
    }(), 5000)
    return () => clearInterval(intId)
  }, [waitingForControl])

  useEffect(() => {
    if (robotId !== store.selectedRobot?._id) {
      setConnState(ConnState.LoadingRobot)
      dispatch(loadRobot(robotId))
      dispatch(fetchMaps(robotId))
    }
  }, [dispatch])

  const render = () => {
    switch (connState) {
      case ConnState.LoadingRobot:
        return <LoadingSpinner />
      case ConnState.FailedToLoadRobot:
        return (
          < Alert color='danger' >
            <h4 className='alert-heading'>Can not load robot information</h4>
            <div className='alert-body'>
              Robot with id: {robotId} can not be loaded. Check list of all Companies: <Link to='/robots'>Robots List</Link>
            </div>
          </Alert >
        )
      case ConnState.WaitingToReconnect:
        return <><LoadingSpinner />Waiting to reconnect to server...</>
      case ConnState.ConnectingToServer:
        return <><LoadingSpinner />Connecting to server...</>
      case ConnState.RequestingControl:
        return <><LoadingSpinner />Requesting Manual Control...</>
      case ConnState.ControlRefused:
        return (
          <Alert color='danger'>
            <h4 className='alert-heading'>Manual Control Refused</h4>
            <div className='alert-body overflow-auto'>
              {controlRefusedMsg}
              <Button className="btn-secondary float-end" onClick={
                () => {
                  setConnState(ConnState.WaitingToReconnect)
                  setWaitingToReconnect(null)
                }}>
                Retry
              </Button>
            </div>
          </Alert>
        )
      default:
        return null
    }
  }

  return [
    connState,
    store.selectedRobot,
    render(),
    sendMessage
  ]
}
