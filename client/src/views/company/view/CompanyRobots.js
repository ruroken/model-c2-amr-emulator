// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
// ** Custom Components
import { defaultColumns} from '../../robot/components'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {Pagination, RefreshButton} from '../../components'

import { formatDateTime, amIAdmin } from '@utils'
import { Card, CardHeader, CardTitle } from 'reactstrap'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { robotsList } from '../../robot/store'
import { useDispatch, useSelector } from 'react-redux'

// ** Styles
import '@styles/base/pages/app-invoice.scss'

const CompanyRobots = ({company}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.robots)
  const { userData: { settings } } = useSelector(state => state.auth)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(5)
  const [sort, setSort] = useState({ serialNumber: -1 })

  const columns = [
    ...defaultColumns(settings),
    {
      name: 'name',
      cell: row => `${row.name}`
    },
    {
      name: 'environment',
      cell: row => (row.environment ? (<Link to={`/environment/${row.environment._id}`}>{`${row.environment.name}`}</Link>)  : null)
    },
    {
      name: 'Last Seen',
      sortable: true,
      sortName: 'lastSeen',
      cell: row => formatDateTime(row.lastSeen, settings?.dateFormat, settings?.timeFormat)
    }
  ]

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }
  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((store.total) / prePage)
//    console.log(prePage, pageCount)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
    setRowsPerPage(parseInt(e.target.value))
  }

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }
  
  const getList = () => {
    dispatch(
      robotsList({
        page: currentPage,
        perPage: rowsPerPage,
        companyId: company._id,
        sort
        //        q: searchValue
      })
    )
  }

  useEffect(() => {
    getList()
  }, [dispatch, currentPage, rowsPerPage, sort])

  //console.log(data)
  return (
    <div>
    <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Robots</CardTitle>
      </CardHeader>
      <div className='react-dataTable'>
      <DataTable
        noHeader
        pagination
        paginationServer
        className='react-dataTable'
        columns={columns}
        sortServer
        onSort={handleSort}
        paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
        paginationTotalRows={(store.total || 0)}
        paginationPerPage={rowsPerPage}
        paginationDefaultPage={currentPage}
        data={store.data || []}
        progressPending={store.loading}
        progressComponent={<LoadingSpinner />}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading} />
    </Card>
    </div>
  )
}

export default CompanyRobots
