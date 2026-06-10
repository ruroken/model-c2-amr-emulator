// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect, useMemo } from 'react'

import DataTable from 'react-data-table-component'
import LoadingSpinner from '../../../@core/components/spinner/Loading-spinner'
import {Pagination, RefreshButton} from '../../components'

import { Card, CardHeader, CardTitle, Button } from 'reactstrap'
import {IoCreateOutline} from 'react-icons/io5'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { tasktypesList } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import AddEditTaskType from '../components/AddEditTaskType'
import { formatDateTime, isViewOnly } from '@utils'
import {useFilter} from "@hooks/useFilter"

// ** Styles
import '@styles/base/pages/app-invoice.scss'

const defaultColumns = [
  {
    name: 'name',
      sortable: true,
      sortName: 'name',
    selector: row => row.name
  },
  {
    name: 'description',
    sortable: true,
    sortName: 'description',
    selector: row => row.description
  }
]

const filterFields = [
  {name: 'name', label: 'Name', type: 'input'},
  {name: 'description', label: 'Description', type: 'input'},
  {name: 'btTemplate', label: 'Template Code', type: 'input'}
]

const TaskTypesList = () => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.tasktypes)

  const [selectedTaskType, setSelectedTaskType] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [showModal, setShowModal] = useState(false)
  const {filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})
  const { userData: { settings } } = useSelector(state => state.auth)

  const handleShowModal = (row) => {
    setSelectedTaskType(row)
    setShowModal(true)
  }

  const columns = useMemo(() => defaultColumns.concat([
    {
      name: 'created',
      minWidth: '200px',
      sortable: true,
      sortName: 'createdAt',
      cell: row => formatDateTime(row.createdAt, settings?.dateFormat, settings?.timeFormat)
    },
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
          <div className={`d-flex column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
          <IoCreateOutline className='me-50 cursor-pointer' title="Edit" size={23} onClick={() => handleShowModal(row)}/>
        </div>
      )
    }
  ]), [settings])

  const getList = () => {
    dispatch(
      tasktypesList({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter
        //        q: searchValue
      })
    )
  }

  const handleSort = async (column, sortDirection) => {
      setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }
  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((store.total) / prePage)
//    console.log(prePage, pageCount)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }
  
  useEffect(() => {
    getList()
  }, [dispatch, currentPage, sort, rowsPerPage, filter])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])
//  console.log(store)
  return (
    <div>
      <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Task Types</CardTitle>
        <Button color='primary' onClick={() => handleShowModal(null)} disabled={isViewOnly()}>
          Add Task Type
        </Button>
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
        data={store.data || []}
        subHeader
        subHeaderComponent={FilterComponent}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
      <AddEditTaskType show={showModal} tasktype={selectedTaskType} setShow={setShowModal}/>
    </Card>
    </div>
  )
}

export default TaskTypesList
