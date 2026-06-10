// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { Fragment, useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'

import DataTable from 'react-data-table-component'
import LoadingSpinner from '../../../@core/components/spinner/Loading-spinner'
import { Pagination } from '../../components'
import {MdOutlineCancel} from "react-icons/md"
import CancelTask from "../../task/components/CancelTask"
import AddEditTask from "../../task/components/AddEditTask"

import { Card, CardHeader, CardTitle } from 'reactstrap'
import {IoCreateOutline} from 'react-icons/io5'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { tasksList } from '../../task/store'
import { useDispatch, useSelector } from 'react-redux'

import {canCancelTask, canEditTask, canRestartTask, getTaskPriority} from "../../task/components"
import { formatDateTime } from '@utils'

// ** Styles
import '@styles/base/pages/app-invoice.scss'

const defaultColumns = (settings) => ([
  {
    sortable: true,
    sortField: 'createdAt',
    name: 'created',
    minWidth: '200px',
    cell: row => formatDateTime(row.createdAt, settings?.dateFormat, settings?.timeFormat)
  }, {
    sortable: true,
    sortField: 'name',
    name: 'name',
    //selector: row => row.name,
    cell: row => <Link to={`/task/${row._id}`}>{`${row.name}`}</Link>
  }, {
    name: 'description',
    selector: row => row.description
  }, {
    sortable: true,
    sortField: 'priority',
    name: 'Priority',
    cell: row => getTaskPriority(row).label
  }, {
    name: 'taskType',
    cell: row => row.type?.name
  }
])

const TasksQueue = ({robot}) => {

  const dispatch = useDispatch()
  const store = useSelector(state => state.tasks)
    const { userData: { settings } } = useSelector(state => state.auth)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(5)
  const [sort, setSort] = useState({ createdAt: 1 })
  const [task, setTask] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [showCancel, setShowCancel] = useState(false)

  const handleShowModal = (row, dialog) => {
    setTask(row)
    dialog(true)
  }

  const columns = useMemo(() => defaultColumns(settings).concat(
    {
      name: 'Actions',
      minWidth: '100px',
      cell: row => (
        <div className='column-action'>
          {canEditTask(row) && <IoCreateOutline size={23} className='me-50 cursor-pointer' title="Edit Task" onClick={() => handleShowModal(row, setShowModal)}/>}
          {canCancelTask(row) && <MdOutlineCancel className='me-50 cursor-pointer' size={20} title="Cancel Task"  onClick={() => handleShowModal(row, setShowCancel)}/>}
        </div>
      )
    }
  ))

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
    dispatch(
      tasksList({
        page: currentPage,
        perPage: rowsPerPage,
        robotId: robot._id,
        status: 'assigned',
        sort
      })
    )
  }

  const handlePagination = page => {
    dispatch(
      tasksList({
        page: page.selected + 1,
        perPage: rowsPerPage,
        robotId: robot._id,
        status: 'assigned',
        sort: {priority: -1, createdAt: 1}
//        q: searchValue
      })
    )
    setCurrentPage(page.selected + 1)
  }
  const handlePerPage = e => {
    dispatch(
      tasksList({
        page: currentPage,
        perPage: parseInt(e.target.value),
        robotId: robot._id,
        status: 'assigned',
        sort: {priority: -1, createdAt: 1}
//        q: searchValue
      })
    )
    setRowsPerPage(parseInt(e.target.value))
  }

  useEffect(() => {
    dispatch(
      tasksList({
        page: currentPage,
        perPage: rowsPerPage,
        robotId: robot._id,
        status: 'assigned',
        sort: {priority: -1, createdAt: 1}
  //        q: searchValue
      })
    )
  }, [dispatch, currentPage, rowsPerPage])
//  console.log(store)
  return (
    <div>
    <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Tasks</CardTitle>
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
        paginationComponent={(props) => Pagination({...props, onChangePage: handlePagination})}
        paginationTotalRows={(store.total || 0)}
        paginationPerPage={rowsPerPage}
        paginationDefaultPage={currentPage}
        progressPending={store.loading}
        progressComponent={<LoadingSpinner />}
        data={store.data || []}
      />
      </div>
      <AddEditTask task={task} setShow={setShowModal} show={showModal}/>
      <CancelTask show={showCancel} task={task} setShow={setShowCancel}/>
    </Card>
    </div>
  )
}

export default TasksQueue
