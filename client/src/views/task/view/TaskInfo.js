
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useSelector} from "react-redux"

import {Col, Card, CardBody, Table, Button} from 'reactstrap'
import {MdDoneOutline, MdOutlineCancel, MdRestartAlt} from "react-icons/md"
import AddEditTask from "../components/AddEditTask"
import AssignRobotTask from "../components/AssignRobotTask"
import CancelTask from "../components/CancelTask"
import RestartTask from '../components/RestartTask'
import MarkTaskCompleted from "../components/MarkTaskCompleted"
import { getTaskStatus, getTaskPriority, canCancelTask, canEditTask, canRestartTask} from "../components"
import { formatDateTime, amIAdmin, isViewOnly } from '@utils'
// ** Styles
import '@styles/base/pages/app-invoice.scss'


const escapedNewLineToLineBreakTag = (string) => {
  return (string || '').split('\n').map((item, index) => {
    return (index === 0) ? item : [<br key={index} />, item]
  })
}

const TaskInfo = ({task}) => {
  const [showEdit, setShowEdit] = useState(false)
  const [showAssign, setShowAssign] = useState(false)
  const [showCancel, setShowCancel] = useState(false)
  const [showRestart, setShowRestart] = useState(false)
  const [showCompleted, setShowCompleted] = useState(false)
  const { userData: { settings } } = useSelector(state => state.auth)

  return task ? (
    <Card>
      <CardBody>
        <Col className="p-0 mt-xl-0">
          <Table responsive >
            <tbody>
            <tr>
              <td>Type</td>
              <td colSpan={2}>{task.type?.name}</td>
            </tr>
            <tr>
              <td>Name</td>
              <td colSpan={2}>{task.name}</td>
            </tr>
            <tr>
              <td>Priority</td>
              <td colSpan={2}>{getTaskPriority(task).label}</td>
            </tr>
            <tr>
              <td>Status</td>
              <td>{getTaskStatus(task).label}</td>
              <td className="">
                <div className="d-flex">
                  {canCancelTask(task) && (
                    <MdOutlineCancel className="cursor-pointer mr-1" size={25} title="Cancel Task" onClick={() => setShowCancel(true)} style={{
                      pointerEvents: isViewOnly() ? 'none' : 'initial',
                      opacity: isViewOnly() ? 0.5 : 1
                    }} />
                  )}
                  {['in-progress', 'assigned'].includes(task.status) && amIAdmin() && (
                    <MdDoneOutline className="cursor-pointer" size={20} title="Complete Task" onClick={() => setShowCompleted(true)} style={{
                      pointerEvents: isViewOnly() ? 'none' : 'initial',
                      opacity: isViewOnly() ? 0.5 : 1
                    }} />
                  )}
                </div>
              </td>
            </tr>
            <tr>
              <td>Assigned Robot</td>
              <td>
                {task.robot ? <Link className="me-1" to={`/robot/${task.robot._id}`}>{task.robot.serialNumber}</Link> : null}
              </td>
              <td>
                {canEditTask(task) && (
                  <Button size="sm" color="primary" onClick={() => setShowAssign(true)} disabled={isViewOnly()}>
                    {task.robot ? 'Reassign' : 'Assign'}
                  </Button>
                )}
                {canRestartTask(task) && <MdRestartAlt className="cursor-pointer" size={20} title="Restart Task" onClick={() => setShowRestart(true)} />}
              </td>
            </tr>
            <tr>
              <td>Item</td>
              <td colSpan={2}><Link to={`/item/${task.item?._id}`}>{task.item?.name}</Link></td>
            </tr>
            <tr>
              <td>Source</td>
              <td colSpan={2}>
                <Link to={`/environment/${task.source?.environment?._id}`}>{task.source?.environment?.name} </Link>
                &rarr;
                <Link to={`/workspace/${task.source?._id}`}> {task.source?.name}</Link>
                {task.source_area && <span> &rarr; {task.source_area.name}</span>}
              </td>
            </tr>
            <tr>
              <td>Destination</td>
              <td colSpan={2}>
                <Link
                  to={`/environment/${task.destination?.environment?._id}`}
                >{task.destination?.environment?.name} </Link>
                &rarr;
                <Link to={`/workspace/${task.destination?._id}`}> {task.destination?.name}</Link>
                {task.destination_area && <span> &rarr; {task.destination_area.name}</span>}
              </td>
            </tr>

            {!!task.comments && <tr>
              <td>Comments</td>
              <td colSpan={2}>
              <p>{escapedNewLineToLineBreakTag(task.comments)}</p>
              </td>
            </tr>}
            {!!task.startAt && (
              <tr>
                <td>Start At</td>
                <td colSpan={2}>{formatDateTime(task.startAt, settings?.dateFormat, settings?.timeFormat)}</td>
              </tr>
            )}
            <tr>
              <td>Created At</td>
              <td colSpan={2}>{formatDateTime(task.createdAt, settings?.dateFormat, settings?.timeFormat)}</td>
            </tr>
            {!!task.createdBy && <tr>
              <td>Created By</td>
              <td colSpan={2}>{task.createdBy?.fullname} ({task.createdBy?.username})</td>
            </tr>}
            {!!task.finishedAt && (
              <>
                <tr>
                  <td>Finished</td>
                  <td colSpan={2}>{formatDateTime(task.finishedAt, settings?.dateFormat, settings?.timeFormat)}</td>
                </tr>
                {task.status === 'completed' && (
                  <tr>
                    <td>Expense / Earning / Profit</td>
                    <td>
                      ${task.company.costModule?.taskCost} / ${task.company.costModule?.taskProfit} / ${task.company.costModule?.taskProfit - task.company.costModule?.taskCost}
                    </td>
                  </tr>
                )}
              </>
            )}
            </tbody>
          </Table>
          {canEditTask(task) && <div className="d-flex justify-content-center pt-0 pb-2 mt-1">
            <Button color="primary" onClick={() => setShowEdit(true)} disabled={isViewOnly()}>Edit</Button>
          </div>}
        </Col>
        {/* <WorkspaceInfo store={store} /> */}
      </CardBody>
      <AddEditTask task={task} show={showEdit} setShow={setShowEdit} companyId={task.company?._id}/>
      <AssignRobotTask task={task} setShow={setShowAssign} show={showAssign} envId={task.source?.environment._id}/>
      <CancelTask show={showCancel} setShow={setShowCancel} task={task} />
      <RestartTask show={showRestart} setShow={setShowRestart} task={task} />
      {['in-progress', 'assigned'].includes(task.status) && amIAdmin() && <MarkTaskCompleted show={showCompleted} setShow={setShowCompleted} task={task}/>}
    </Card>
  ) : null
}

export default TaskInfo
