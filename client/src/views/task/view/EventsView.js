// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from 'react'
import DataTable from 'react-data-table-component'
import { Pagination } from '../../components'

import { formatDateTime } from '@utils'
import { Card, CardHeader, CardTitle } from 'reactstrap'

// ** Styles
import '@styles/base/pages/app-invoice.scss'
//import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'
import {useSelector} from "react-redux"

const EventsView = ({events}) => {
  const { userData: { settings } } = useSelector(state => state.auth)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil(events.length / prePage)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

//  console.log(events)
  const sortedevents = [...events].sort((a, b) => { return (a.timestamp > b.timestamp) ? -1 : ((b.timestamp > a.timestamp) ? 1 : 0) })

  const columns = [
    {
      sortable: true,
      name: 'timestamp',
      sortField: 'timestamp',
      width: '180px',
      cell: row => formatDateTime(row.timestamp, settings?.dateFormat, settings?.timeFormat)
    }, {
      name: 'message',
      selector: row => row.msg
    }
  ]

  return (
    <div>
    <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Task Events</CardTitle>
      </CardHeader>
      <div className='react-dataTable'>
      <DataTable
        noHeader
        pagination
        className='react-dataTable'
        columns={columns}
        paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
        paginationTotalRows={sortedevents.length}
        paginationPerPage={rowsPerPage}
        paginationDefaultPage={currentPage}
        data={sortedevents}
      />
      </div>
    </Card>
    </div>
  )
}

export default EventsView
