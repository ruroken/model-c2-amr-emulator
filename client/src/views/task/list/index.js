// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect, useMemo, useRef} from 'react'
import {Link, useParams} from 'react-router-dom'

import DataTable from 'react-data-table-component'
import LoadingSpinner from '@components/spinner/Loading-spinner'
import {
  Pagination,
  CompanySelect,
  EnvironmentSelect,
  RobotSelect,
  TaskTypeSelect,
  TaskStatusSelect,
  PriorityStatusSelect,
  RefreshButton
} from '../../components'

import { Card, CardHeader, CardTitle, Button } from 'reactstrap'
import { MdOutlineCancel, MdRestartAlt } from 'react-icons/md'

import { IoCreateOutline, IoDuplicateOutline } from 'react-icons/io5'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { tasksList } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import AddEditTask from '../components/AddEditTask'
import CancelTask from '../components/CancelTask'
import RestartTask from '../components/RestartTask'
import {  useFilter} from "@hooks/useFilter"

import { getTaskStatus, getTaskPriority, canEditTask, canCancelTask, canRestartTask } from "../components"
//import { RobotMiniView } from '../../robot/components'
import { formatDateTime, isViewOnly } from '@utils'
import {amIAdmin, scrollToRef} from "../../../utility/Utils"

// ** Styles
import '@styles/base/pages/app-invoice.scss'

/*
 {
  name,
  fieldName,
  type: string/number/date/select(env, workspace, taskType, robot)
 }
*/
const ExpandableTable = ({ data }) => {
  return (
    <div className='expandable-content p-2'>
      <p>
        <span className='fw-bold'>Task UID:</span> {data._id}
      </p>
      <p>
        <span className='fw-bold'>Type:</span> {data.type?.name}
      </p>
      <p>
        <span className='fw-bold'>Comments:</span> {data.comments}
      </p>
      <p>
        <span className='fw-bold'>Created By:</span> {data.createdBy?.fullname}
      </p>
    </div>
  )
}


const TasksList = ({companyId, wsId, envId, envName, userId, itemId, robotId, robotSerialNumber}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.tasks)
  const {isAdvanced, companyId: companyParams, status} = useParams()
  const listRef = useRef(null)
  const defaultRowsPerPage = useMemo(() => (
    isAdvanced || (companyParams && !amIAdmin()) || (!companyId && !wsId && !envId && !userId && !itemId && !robotId) ? 20 : 5
  ), [isAdvanced, wsId, envId, userId, itemId, robotId])
  const [task, setTask] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage)
  const [showModal, setShowModal] = useState(false)
  const [showCancel, setShowCancel] = useState(false)
  const [showRestart, setShowRestart] = useState(false)
  const [sort, setSort] = useState({createdAt: -1})
  const { userData: { settings } } = useSelector(state => state.auth)

  const defaultColumns = useMemo(() => [
    {
      sortable: true,
      name: 'name',
      sortField: 'name',
      //selector: row => row.name,
      cell: row => <Link to={`/task/${row._id}`}>{`${row.name}`}</Link>
    }, {
      sortable: true,
      name: 'Priority',
      sortField: 'priority',
      cell: row => getTaskPriority(row).label
    }, {
      sortable: true,
      name: 'Status',
      sortField: 'status',
      cell: row => getTaskStatus(row).label
    }, {
      name: 'Robot',
      sortable: true,
      sortField: 'robot.serialNumber',
      cell: row => (row.robot ? <Link to={`/robot/${row.robot._id}`}>{row.robot.serialNumber}</Link> : null)
    }, {
      sortable: true,
      name: 'created',
      sortField: 'createdAt',
      minWidth: '200px',
      cell: row => formatDateTime(row.createdAt, settings?.dateFormat, settings?.timeFormat)
    }
  ], [settings])

  const filterFields = useMemo(() => (
    [
      {
        name: 'name',
        label: 'Name',
        type: 'input'
      }, 
      {...isAdvanced || !!status ? {
      name: 'companyId',
      label: 'Company',
      type: 'other',
      component: (props) => (
        <CompanySelect
          {...props}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      ),
      isClearable: true
    } :  {
      name: 'envId',
      label: 'Environment',
      type: 'other',
      component: (props) => (
        <EnvironmentSelect
          {...props}
          isDisabled={!!envId || !!robotId}
          {...!!envId ? {defaultValue: {label: envName}} : {}}
          companyId={companyId || companyParams}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      ),
      isClearable: true
    }}, 
    {
      name: 'robotId',
      label: 'Robot',
      type: 'other',
      component: (props) => (
        <RobotSelect
          {...props}
          isDisabled={!!robotId}
          {...!!robotId && robotSerialNumber ? {defaultValue: {label: robotSerialNumber}} : {}}
          companyId={companyId || companyParams}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      ),
      isClearable: true
    }, {
      name: 'ttypeId',
      label: 'Type',
      type: 'other',
      component: (props) => (
        <TaskTypeSelect
          {...props}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      ),
      isClearable: true
    }, {
      name: 'status',
      label: 'Status',
      type: 'other',
      component: (props) => (
        <TaskStatusSelect
          {...props}
          isDisabled={!!status}
          {...!!status ? {defaultValue: {label: status?.replace(/^\w/, (c) => c.toUpperCase())}} : {}}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      ),
      isClearable: true
    }, {
      name: 'priority',
      label: 'Priority',
      type: 'other',
      component: (props) => (
        <PriorityStatusSelect
          {...props}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      ),
      isClearable: true
    }
    ]
  ), [status, envId, companyId, companyParams])

  const { filter, FilterComponent, clearFilter } = useFilter({ fields: filterFields })

  const handleShowModal = (row, dialog) => {
    setTask(row)
    dialog(true)
  }

  const handleDuplicate = (row) => {
    const {_id, createdAt, finishedAt, updatedAt, ...ntask} = row
    ntask.status = 'pending'
    handleShowModal(ntask, setShowModal)
  }
  const columns = useMemo(() => {
    const columnsToSplice = [...defaultColumns]

    columnsToSplice.splice(3, 0, {
      name: 'Company',
      winWidth: `100px`,
      sortable: true,
      sortField: 'company.name',
      cell: row => (
        <Link to={`/company/${row.company?._id}`}>{row.company?.name}</Link>
      ),
      omit: !isAdvanced
    })

    return columnsToSplice.concat({
        name: 'Actions',
          width: '150px',
        cell: row => (
            <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
              {canEditTask(row) && <IoCreateOutline size={23} className='me-50 cursor-pointer' title="Edit"
                                                    onClick={() => handleShowModal(row, setShowModal)}/>}
              {canCancelTask(row) && <MdOutlineCancel className='me-50 cursor-pointer' size={20} title="Cancel Task"
                                                      onClick={() => handleShowModal(row, setShowCancel)}/>}
              <IoDuplicateOutline className='me-50 cursor-pointer' size={20} title="Duplicate Task"
                                  onClick={() => handleDuplicate(row)}/>
              {canRestartTask(row) && <MdRestartAlt className='me-50 cursor-pointer' size={20} title="Restart Task"
                                                    onClick={() => handleShowModal(row, setShowRestart)}/>}
            </div>
        )
    })
  }, [isAdvanced, settings])

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
  }
  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
    if (listRef.current) {
      scrollToRef(listRef)
    }
  }
  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((store.total) / prePage)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }
  
  const getList = () => {
    dispatch(
      tasksList({
        page: currentPage,
        perPage: rowsPerPage,
        companyId: companyId || companyParams,
        robotId,
        sort,
        wsId,
        filter: {
          ...filter,
          ...status ? {status} : {},
          ...envId ? {envId} : {},
          ...userId ? {createdBy: userId} : {},
          ...itemId ? {itemId} : {}
        }
      })
    )
  }

  useEffect(() => {
    getList()
  }, [dispatch, currentPage, sort, rowsPerPage, filter, status, userId, wsId])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  useEffect(() => {
    clearFilter()
  }, [status])

  return (
    <div ref={listRef}>
    <Card>
      <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Tasks</CardTitle>
          {(!isAdvanced && !status) && <Button color='primary' onClick={() => handleShowModal(null, setShowModal)} disabled={isViewOnly()}>
          New Task
          </Button>
          }
      </CardHeader>
      <div className='react-dataTable'>
      <DataTable
        noHeader
        pagination
        paginationServer
        className='react-dataTable'
        columns={columns}
        onSort={handleSort}
        sortServer
        paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
        paginationTotalRows={(store.total || 0)}
        paginationPerPage={rowsPerPage}
        paginationDefaultPage={currentPage}
        progressPending={store.loading}
        progressComponent={<LoadingSpinner />}
        data={store.data}
        expandableRows
        expandOnRowClicked
        expandableRowsComponent={ExpandableTable}
        
        subHeader
        subHeaderComponent={FilterComponent}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading} listRef={listRef}/>
      <AddEditTask task={task} show={showModal} setShow={setShowModal} companyId={companyId} envView={{name: envName, _id: envId}}/>
      <CancelTask task={task} show={showCancel} setShow={setShowCancel} />
      <RestartTask task={task} show={showRestart} setShow={setShowRestart} />
    </Card>
    </div>
  )
}

export default TasksList
