// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Card, CardHeader, CardTitle } from 'reactstrap'
import DataTable from 'react-data-table-component'
import { ImCross } from 'react-icons/im'

import { useFilter } from '@hooks/useFilter'
import { formatDateTime } from '@utils'
import {
  CompanySelectTypeAhead,
  DatePicker,
  Pagination,
  RefreshButton
} from '../../components'
import LoadingSpinner from '../../../@core/components/spinner/Loading-spinner'
import RobotReassignment from '../../../services/RobotReassignment'
import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const RobotReassignmentList = ({ robotId = null, embedded = false }) => {
  const [rowsPerPage, setRowsPerPage] = useState(embedded ? 5 : 20)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [sort, setSort] = useState({ date: -1 })
  const [data, setData] = useState({ total: 0, reassignments: [] })
  const dateRef = useRef(null)
  const { userData: { settings } } = useSelector(state => state.auth)

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = event => {
    const perPage = parseInt(event.target.value)
    const pageCount = Math.ceil(data.total / perPage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(perPage)
  }

  const handleSort = (column, sortDirection) => {
    setSort({ [column.sortField]: sortDirection === 'desc' ? 1 : -1 })
  }

  const companyFilter = props => (
    <CompanySelectTypeAhead
      {...props}
      className='react-select'
      classNamePrefix='select'
      isClearable={true}
      onChange={value => props.onChange(Array.isArray(value) ? value[0] : value)}
    />
  )

  const filterFields = useMemo(() => [
    {
      name: 'fromCompanyId',
      label: 'From',
      component: companyFilter
    },
    {
      name: 'toCompanyId',
      label: 'To',
      component: companyFilter
    },
    {
      name: 'date',
      label: 'Date',
      component: props => (
        <div className='position-relative'>
          <DatePicker {...props} ref={dateRef} />
          <ImCross
            size={10}
            onClick={() => dateRef.current?.flatpickr?.clear()}
            className='cursor-pointer position-absolute top-50 date-pickr-cancel translate-middle-y'
          />
        </div>
      )
    }
  ], [])

  const { filter, FilterComponent } = useFilter({ fields: filterFields })

  const getData = async () => {
    setLoading(true)
    try {
      const response = await RobotReassignment.reassignments({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter: robotId ? { robotId } : filter
      })
      setData(response.data)
    } catch (error) {
      setData({ total: 0, reassignments: [] })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getData()
  }, [filter, sort, rowsPerPage, currentPage, robotId])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  const columns = useMemo(() => [
    {
      name: 'Robot',
      sortable: true,
      sortField: 'robot.serialNumber',
      cell: row => (
        <Link to={`/robot/${row.robot?._id}`}>
          {row.robot?.serialNumber || row.robot?.name || 'Unknown robot'}
        </Link>
      )
    },
    {
      name: 'From',
      sortable: true,
      sortField: 'fromCompany.name',
      cell: row => (row.fromCompany ? (
        <Link to={`/company/${row.fromCompany._id}`}>{row.fromCompany.name}</Link>
      ) : 'Unassigned')
    },
    {
      name: 'To',
      sortable: true,
      sortField: 'toCompany.name',
      cell: row => (row.toCompany ? (
        <Link to={`/company/${row.toCompany._id}`}>{row.toCompany.name}</Link>
      ) : 'Unassigned')
    },
    {
      name: 'Full Name',
      sortable: true,
      sortField: 'reassignedBy.fullname',
      cell: row => row.reassignedBy?.fullname || row.username || 'Unknown'
    },
    {
      name: 'Date',
      sortable: true,
      sortField: 'date',
      cell: row => formatDateTime(
        row.date,
        settings?.dateFormat,
        settings?.timeFormat
      )
    }
  ], [settings])

  return (
    <div>
      <Card>
        <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Robot Reassignments</CardTitle>
        </CardHeader>
        <div className='react-dataTable'>
          <DataTable
            noHeader
            pagination
            paginationServer
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            paginationComponent={props => (
              <Pagination
                {...props}
                rowsPerPage={rowsPerPage}
                onChangePage={handlePagination}
                onChangeRowsPerPage={handlePerPage}
                hideRowsPerPage={embedded}
              />
            )}
            paginationTotalRows={data.total || 0}
            className='react-dataTable'
            columns={columns}
            progressPending={loading}
            progressComponent={<LoadingSpinner />}
            data={data.reassignments}
            {...(!embedded ? { subHeader: true, subHeaderComponent: FilterComponent } : {})}
            onSort={handleSort}
            sortServer
          />
        </div>
        <RefreshButton onClick={getData} loading={loading} />
      </Card>
    </div>
  )
}

export default RobotReassignmentList
