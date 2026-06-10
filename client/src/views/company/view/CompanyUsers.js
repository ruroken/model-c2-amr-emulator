// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { Fragment, useState, useEffect, useMemo } from 'react'

// ** Custom Components
import { defaultColumns} from '../../user/components'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {Pagination, RefreshButton} from '../../components'

import { Card, CardHeader, CardTitle } from 'reactstrap'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { usersList } from '../../user/store'
import { useDispatch, useSelector } from 'react-redux'

// ** Styles
import '@styles/base/pages/app-invoice.scss'


const CompanyUsers = ({company}) => {
  //console.log(company)

  const dispatch = useDispatch()
  const store = useSelector(state => state.users)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(5)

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
  
  const getList = () => {
    dispatch(
      usersList({
        page: currentPage,
        perPage: rowsPerPage,
        companyId: company._id
        //        q: searchValue
      })
    )
  }

  useEffect(() => {
    getList()
  }, [dispatch, currentPage, rowsPerPage])

  //console.log(data)
  return (
    <div>
    <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Users</CardTitle>
      </CardHeader>
      <div className='react-dataTable'>
      <DataTable
        noHeader
        pagination
        paginationServer
        className='react-dataTable'
        columns={defaultColumns}
        paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
        paginationTotalRows={(store.total || 0)}
        paginationPerPage={rowsPerPage}
        paginationDefaultPage={currentPage}
        data={store.data || []}
        progressPending={store.loading}
        progressComponent={<LoadingSpinner />}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
    </Card>
    </div>
  )
}

export default CompanyUsers