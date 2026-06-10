
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect} from 'react'
import { useParams, Link } from 'react-router-dom'
import { CardTitle, Row, Col, Alert } from 'reactstrap'

import {loadRobot, clearSelection} from '../store'
import {fetchMaps} from '../../mapview/store'
import { useSelector, useDispatch } from 'react-redux'

import RobotInfo from './RobotInfo'
import RobotDashboard from "../../dashboard/robot"
import TasksQueue from './TasksQueue'
import TasksList from "../../task/list"
import ChargingEventsList from "../../chargingEvent/list"
import LowLevelList from "../../audit/components/LowLevelList"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
// ** Styles
import '@styles/base/pages/app-invoice.scss'
import Robot from "../../../services/Robot"
import {amIAdmin} from '@utils'


const RobotView = () => {
  const { id } = useParams()

  const store = useSelector(state => state.robots)
  const mapviewStore = useSelector(state => state.mapview)
  const dispatch = useDispatch()
  const isTheRobotTypeACart = store.selectedRobot?.modelType && store.selectedRobot?.modelType === 'cart'
    const [lastWaypoint, setLastWaypoint] = useState(null)

    const getData = async () => {
        try {
            const res = await new Robot(id).movementChunks({
                page: 1,
                perPage: 1,
                sort: {startDate: -1}
            })
            setLastWaypoint(res.data.movementChunks[0].movementTo)
        } catch (e) {
            setLastWaypoint(null)
        }
    }

  useEffect(() => {

    if (id !== store.selectedRobot?._id) {
      dispatch(loadRobot(id))
      dispatch(fetchMaps(id))
    } else {
      dispatch(fetchMaps(store.selectedRobot?._id))
    }
    getData()
    return () => {
      dispatch(clearSelection())
    }
  }, [dispatch])


  return store.selectedLoading ? <LoadingSpinner /> : !store.selectedRobot ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load robot information</h4>
      <div className='alert-body'>
        Robot with id: {id} can not be loaded. Check list of all Companies: <Link to='/robots'>Robots List</Link>
      </div>
    </Alert>
  ) : (
    <div>
      <CardTitle tag='h4'>Robots &rarr; {store.selectedRobot.serialNumber}</CardTitle>
      <Row>
        <RobotDashboard isCart={isTheRobotTypeACart} robot={store.selectedRobot} robotId={store.selectedRobot?._id} maps={mapviewStore.maps} robotInfo={<RobotInfo lastWaypoint={lastWaypoint} store={store}/>} showReassignments={amIAdmin()}/>
          {
              !isTheRobotTypeACart && (<Col>
                  <TasksList companyId={store.selectedRobot?.company?._id} robotId={store.selectedRobot?._id} robotSerialNumber={store.selectedRobot?.serialNumber}/>
                  {/*<TasksQueue robot={store.selectedRobot} />*/}
              </Col>)
          }
        {/*<Col xs={12}>*/}
        {/*  <ChargingEventsList robotId={id} robotSerialNumber={store.selectedRobot?.serialNumber}/>*/}
        {/*</Col>*/}
      </Row>
    </div>
  )
}

export default RobotView
