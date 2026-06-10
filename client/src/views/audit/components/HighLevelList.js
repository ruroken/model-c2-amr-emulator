// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect, useMemo, useState } from "react"
import {Card, CardHeader, CardTitle} from "reactstrap"
import DataTable from 'react-data-table-component'
import {Link} from "react-router-dom"

import { useFilter } from "@hooks/useFilter"
import { formatDateTime } from '@utils'
import {DatePicker, Pagination, RefreshButton, RobotSelect} from "../../components"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import HighLevelAudit from "../../../services/HighLevelAudit"
import {secondsToTime} from "../../../utility/Utils"
import '@styles/base/pages/app-invoice.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'
import {useSelector} from "react-redux"


const LowLevelList = () => {
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [loading, setLoading] = useState(false)
  const [sort, setSort] = useState({ createdAt: -1 })
  const [audits, setAudits] = useState({})
  const { userData: { settings } } = useSelector(state => state.auth)

  const columns = useMemo(() => [
    {
      name: 'Robot ID',
      sortable: true,
      sortField: 'robot.serialNumber',
      selector: row => row.robot.serialNumber,
      cell: row => <Link to={`/robot/${row.robot._id}`}>{row.robot.serialNumber}</Link>
    },
    {
      name: 'Task',
      sortable: true,
      sortField: 'task.name',
      cell: row => <Link to={`/task/${row.task?._id}`}>{row.task?.name}</Link>
    },
    {
      name: 'Status',
      sortable: true,
      sortField: 'task.status',
      cell: row => row.task?.status
    },
    {
      name: 'Environment',
      sortable: true,
      sortField: 'environment.name',
      cell: row => <Link to={`/environment/${row.environment?._id}`}>{row.environment?.name}</Link>
    },
    {
      name: 'Created At',
      sortable: true,
      sortField: 'createdAt',
      minWidth: '200px',
      cell: row => formatDateTime(row.createdAt, settings?.dateFormat, settings?.timeFormat)
    },
    {
      name: 'Position',
      sortable: true,
      sortField: 'position',
      cell: row => row.position
    },
    {
      name: 'Time',
      sortable: true,
      sortField: 'time',
      cell: row => secondsToTime(row.time)
    }
  ], [settings])

  const filterFields = useMemo(() => (
    [
      {
        name: 'robotId',
        label: 'Robot',
        type: 'other',
        component: (props) => (
          <RobotSelect
            {...props}
            className='react-select'
            classNamePrefix='select'
          />
        ),
        isClearable: true
      },
      {
        name: 'dateFrom',
        label: 'Date From',
        component: props => (
          <DatePicker {...props}/>
        )
      },
      {
        name: 'dateTo',
        label: 'Date To',
        component: props => (
          <DatePicker {...props}/>
        )
      }
    ]
  ), [])

  const { filter, FilterComponent, clearFilter } = useFilter({ fields: filterFields })

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((audits.total) / prePage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
  }

  const getList = async () => {
    setLoading(true)
    try {
      const res = await HighLevelAudit.list({
        params: {
          page: currentPage,
          perPage: rowsPerPage,
          filter,
          sort
        }
      })

      const highLevelAudit = res.data.highLevelAudit.map((item) => ({
        robot: {
          _id: item.robot._id,
          serialNumber: item.robot.serialNumber
        },
        task: {
          _id: item.task._id,
          name: item.task.name,
          status: item.task.status
        },
        environment: {
          _id: item.environment._id,
          name: item.environment.name
        },
        position: item.position,
        createdAt: item.createdAt,
        time: item.time
      }))

      setAudits({...res.data, highLevelAudit})
    } catch (e) {
      console.log(e)
      setAudits(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getList()
  }, [currentPage, rowsPerPage, filter, sort])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  return (
    <div>
      <Card>
        <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>High Level Log</CardTitle>
        </CardHeader>
        <div className='react-dataTable p-0'>
          <DataTable
            noHeader
            pagination
            paginationServer
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination}
                                                        onChangeRowsPerPage={handlePerPage}/>}
            paginationTotalRows={(audits?.total || 0)}
            className='react-dataTable'
            columns={columns}
            data={(audits?.highLevelAudit || [])}
            progressPending={loading}
            progressComponent={<LoadingSpinner />}

            subHeader
            subHeaderComponent={FilterComponent}
            onSort={handleSort}
            sortServer
          />
        </div>
        <RefreshButton onClick={getList} loading={loading}/>
      </Card>
    </div>
  )
}

export default LowLevelList
