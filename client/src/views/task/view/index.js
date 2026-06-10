// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useEffect, useMemo, useState} from 'react'
import {useParams} from 'react-router-dom'
import {toast} from "react-toastify"

import {CardTitle, Row, Col, Alert, TabContent, TabPane, Nav, NavItem, NavLink} from 'reactstrap'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {loadTask, clearSelection, getTaskHistory} from '../store'
import {useSelector, useDispatch} from 'react-redux'

import TaskInfo from './TaskInfo'  
import EventsView from './EventsView'
import HistoryTable from '../../components/HistoryTable'
import TaskSnapshots from "../components/TaskSnapshots"
import Task from "../../../services/Task"
// ** Styles
import '@styles/base/pages/app-invoice.scss'


const TaskView = () => {
  const {id} = useParams()
  const [activeTab, setActiveTab] = useState('general')
  const [snapshotsData, setSnapshotsData] = useState({total: 0, snapshots: []})
  const [snapshotsLoading, setSnapshotsLoading] = useState(false)
  const store = useSelector(state => state.tasks)
  const currentUser = useSelector(state => state.auth?.userData)
  const dispatch = useDispatch()

  const getSnapshots = async () => {
    setSnapshotsLoading(true)
    try {
      const res = await new Task(id).snapshots()
      setSnapshotsData(res.data)
    } catch (error) {
      toast.error(error || 'Can not load snapshots')
      setSnapshotsData({total: 0, snapshots: []})
    } finally {
      setSnapshotsLoading(false)
    }
  }

  useEffect(() => {
    dispatch(loadTask(id))
    getSnapshots()
    return (() => dispatch(clearSelection()))
  }, [dispatch])

  const task = store.selectedTask

  const GeneralTab = (
    <>
      <Col xs='7'>
        <TaskInfo task={task}/>
      </Col>
      <Col>
        <EventsView events={task?.events} />
      </Col>
      {currentUser.role === 'admin' && (
        <Row>
          <Col xs='12'>
            <HistoryTable
              id={id}
              fetchFunction={getTaskHistory}
              selectorCallback={state => state.tasks.history}
            />
          </Col>
        </Row>
      )}
    </>
  )

  return store.selectedLoading ? <div><LoadingSpinner /></div> : !task ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Task</h4>
      <div className='alert-body'>
        Task with id: {id} can not be loaded.
      </div>

    </Alert>
  ) : (
    <div>
      <CardTitle tag='h4'>Tasks &rarr; {task.name}</CardTitle>
      <Row>
        <Nav tabs>
          <NavItem>
            <NavLink active={activeTab === 'general'} onClick={() => setActiveTab('general')}>General</NavLink>
          </NavItem>
          <NavItem>
            <NavLink
              active={activeTab === 'snapshots'}
              disabled={!(snapshotsData.total > 0) || snapshotsLoading}
              onClick={() => setActiveTab('snapshots')}
            >
              Snapshots
            </NavLink>
          </NavItem>
        </Nav>
        <TabContent activeTab={activeTab}>
          <TabPane tabId="general">
            {GeneralTab}
          </TabPane>
          <TabPane tabId="snapshots">
            <TaskSnapshots
              // taskId={task._id}
              // isShown={activeTab === 'snapshots'}
              snapshotsData={snapshotsData}
              loading={snapshotsLoading}
            />
          </TabPane>
        </TabContent>
      </Row>
    </div>
  )
}

export default TaskView
