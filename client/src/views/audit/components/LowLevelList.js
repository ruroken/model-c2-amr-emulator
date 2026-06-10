// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import {Link} from "react-router-dom"
import {Card, CardHeader, CardTitle, Table} from "reactstrap"
import DataTable from 'react-data-table-component'
import {useSelector} from "react-redux"

import {useFilter} from "@hooks/useFilter"
import {formatDateTime} from '@utils'
import LowLevelAudit from "../../../services/LowLevelAudit"
import {DatePicker, Pagination, RefreshButton, RobotSelect} from "../../components"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import '@styles/base/pages/app-invoice.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const level_map = {0: 'OK', 1: 'WARN', 2: 'ERROR'}

const ExpandableTable = ({data}) => {
  return (
    <div className='expandable-content p-2'>
      <p>
        <span className='fw-bold'>Level:</span> {level_map[data.level]}
      </p>
      <p>
        <span className='fw-bold'>Hardware Id:</span> {data.hardware_id}
      </p>
      <p>
        <span className='fw-bold'>Name:</span> {data.name}
      </p>
      <p>
        <span className='fw-bold'>Message:</span> {data.message}
      </p>
      {!!data.values?.length &&
      <p className='fw-bold'>
        Values: 
        <Table className="w-25 text-sm small" responsive size="sm"><tbody>{data.values.map(v => <tr><td>{v.key}</td><td>{v.value}</td></tr>)}</tbody></Table>
      </p>
      }
    </div>
  )
}


const LowLevelList = ({robot}) => {
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(!robot ? 20 : 5)
  const [loading, setLoading] = useState(false)
  const [sort, setSort] = useState({createdAt: -1})
  const [audits, setAudits] = useState({})
  const robotId = robot?._id
  const { userData: { settings } } = useSelector(state => state.auth)
  // props history
  // const robotId = history?.location?.state?.robotId || null
  // const robotName = history?.location?.state?.robotName || null

  const columns = useMemo(() => [
    {
      name: 'Robot ID',
      sortable: true,
      sortField: 'robot.serialNumber',
      cell: row => <Link to={`/robot/${row.robot._id}`}>{row.robot.serialNumber}</Link>
    },
    {
      name: 'Company',
      cell: row => <Link to={`/company/${row.robot.company?._id}`}>{row.robot.company?.name}</Link>
    },
    {
      name: 'Environment',
      cell: row => <Link to={`/environment/${row.robot.environment?._id}`}>{row.robot.environment?.name}</Link>
    },
    {
      name: 'Created At',
      sortable: true,
      sortField: 'timestamp',
      cell: row => formatDateTime(row.createdAt, settings?.dateFormat, settings?.timeFormat)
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
            isDisabled={!!robot}
            defaultValue={robotId ? {value: robotId, label: robot.serialNumber} : null}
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

  const {filter, FilterComponent, clearFilter} = useFilter({fields: filterFields})

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((audits.total) / prePage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const getList = async () => {
    setLoading(true)
    try {
      const res = await LowLevelAudit.list({
        params: {
          page: currentPage,
          perPage: rowsPerPage,
          filter: {
            ...filter,
            robotId: filter.robotId ? filter.robotId : robotId
          },
          sort
        }
      })

      const lowLevelAudit = res.data.lowLevelAudit.map((item) => ({
        robot: {
          _id: item.robot._id,
          serialNumber: item.robot.serialNumber,
          ...item.robot
        },
        level: item.level,
        hardware_id: item.hardware_id,
        name: item.name,
        message: item.message,
        values: item.values,
        createdAt: item.timestamp

      }))

      setAudits({...res.data, lowLevelAudit})
    } catch (e) {
      console.log(e)
      setAudits(null)
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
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
          <CardTitle tag='h4'>Low Level Log</CardTitle>
        </CardHeader>
        <div className='react-dataTable'>
          <DataTable
            noHeader
            pagination
            paginationServer
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage}
                                                        onChangePage={handlePagination}
                                                        onChangeRowsPerPage={handlePerPage}/>}
            paginationTotalRows={(audits?.total || 0)}
            className='react-dataTable'
            columns={columns}
            data={(audits?.lowLevelAudit || [])}
            progressPending={loading}
            progressComponent={<LoadingSpinner/>}
            expandableRows
            expandOnRowClicked
            expandableRowsComponent={ExpandableTable}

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
