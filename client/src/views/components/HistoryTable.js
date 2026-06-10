
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import React, {useEffect, useState} from 'react'
import {Link} from 'react-router-dom'

import { Card, CardHeader, CardTitle } from 'reactstrap'
import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../@core/components/spinner/Loading-spinner"
import {useFilter} from "../../utility/hooks/useFilter"
import { useSelector, useDispatch } from 'react-redux'
import { Pagination, UserSelect, DatePicker } from '.'
import { formatDateTime } from '@utils'

import {GrUpdate, GrAdd} from 'react-icons/gr'

const renderMethod = (method) => {
  return method === 'update' ? <GrUpdate size={20} /> : (method === 'create' ? <GrAdd size={20}/> : null)
}
const historyColumns = (settings) => ([
  {
    name: '',
    cell: row => renderMethod(row.method),
    width: '60px'
  }, {
    name: 'Changed At',
    sortField: 'createdAt',
    sortable: true,
    width: '200px',
    cell: row => formatDateTime(row.changedAt, settings?.dateFormat, settings?.timeFormat)
  }, {
    name: 'Changed By',
    width: '25%',
    cell: row => (row.changedBy ? <Link to={`/user/${row.changedBy._id}`}>{row.changedBy.fullname}</Link> : null)
  }, {
    name: 'Comment',
    cell: row => row.comment
  }
])

const historyFilters = [
  {
    label: 'Changed At Start',
    name: 'changedStart',
    type: 'other',
    component: (props) => (
      <DatePicker
        {...props}
        name="changedAt"
      />
    )
  }, {
    label: 'Changed At End',
    name: 'changedEnd',
    type: 'other',
    component: (props) => (
      <DatePicker
        {...props}
        name="changedAt"
      />
    )
  }, {
    label: 'Changed By',
    name: 'changedBy',
    type: 'other',
    component: (props) => (
      <UserSelect
        {...props}
        name="changedBy"
        className='react-select'
        classNamePrefix='select'
        isClearable={true}
      />
    )
  }
]

const HistoryTable = ({fetchFunction, selectorCallback, id}) => {
  const store = useSelector(selectorCallback)
  const dispatch = useDispatch()
  const {filter, FilterComponent} = useFilter({fields: historyFilters})
  const [sort, setSort] = useState({})
  const [rowsPerPage, setRowsPerPage] = useState(5)
  const [currentPage, setCurrentPage] = useState(1)
  const { userData: { settings } } = useSelector(state => state.auth)

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
  }

  const handlePagination = page => {
    //console.log('page: ', page)
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil(store.total / prePage)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  useEffect(() => {
    dispatch(
      fetchFunction({
        page: currentPage,
        perPage: rowsPerPage,
        id,
        filter,
        sort
      })
    )
  }, [dispatch, id, filter, sort, currentPage, rowsPerPage])

  return (
    <Card className="overflow-hidden">
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Task History</CardTitle>
      </CardHeader>
      <div className="react-dataTable">
        <DataTable
          noHeader
          pagination
          paginationServer
          paginationPerPage={rowsPerPage}
          paginationDefaultPage={currentPage}
          paginationTotalRows={store.total || 0}
          paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
          className="react-dataTable"
          columns={historyColumns(settings)}
          data={store.data}
          onSort={handleSort}
          sortServer
          progressPending={store.loading}
          progressComponent={<LoadingSpinner/>}
          subHeader
          subHeaderComponent={FilterComponent}
        />
      </div>
    </Card>
  )
}

export default HistoryTable
