// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Card, CardBody, CardHeader, CardTitle } from "reactstrap"
import { useSelector } from "react-redux"
import DataTable from 'react-data-table-component'
import { ImCross } from "react-icons/im"

import { useFilter } from "@hooks/useFilter"
import { formatDateTime } from '@utils'
import Robot from "../../../services/Robot"
import ChargingStation from "../../../services/ChargingStation"
import Company from "../../../services/Company"
import { amIAdmin } from "../../../utility/Utils"
import { DatePicker, Pagination, RefreshButton, RobotSelect, SelectChargingStation } from "../../components"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import '@styles/base/pages/app-invoice.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const ExpandableTable = ({ data }) => {
  console.log(data)
  return (
    <div className='expandable-content p-2'>
      {amIAdmin() && (
        <p>
          <span className="fw-bold">Company:</span> <Link to={`/company/${data.company?._id}`}>{data.company?.name}</Link>
        </p>
      )}
      <p>
        <span className="fw-bold">Station:</span> <Link to={`/stations/${data.station?._id}`}>{data.station?.serialNumber}</Link>
      </p>
      <p>
        <span className="fw-bold">Environment:</span> <Link to={`/stations/${data.station?._id}`}>{data.station?.environment?.name}</Link>
      </p>
      <p>
        <span className="fw-bold">Energy Used:</span> {data.energyUsed}
      </p>
      <p>
        <span className="fw-bold">Rate:</span> {data.rate}
      </p>
    </div>
  )
}

const ChargingEventsList = ({ robotId, stationId, stationSerialNumber, robotSerialNumber }) => {
  const [events, setEvents] = useState({})
  const [loading, setLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(!robotId && !stationId ? 20 : 5)
  const [sort, setSort] = useState({ createdAt: -1 })
  const { userData: { settings } } = useSelector(state => state.auth)
  const listRef = useRef(null)
  const datePickerRef = useRef(null)
  const { companyId } = useParams()
  const queryParams = new URLSearchParams(window.location.search)
  const ids = queryParams.get('ids')?.split(',')

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((events.total) / prePage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const filterFields = useMemo(() => ([
    {
      name: 'station',
      label: 'Charging Station',
      component: (props) => (
        <SelectChargingStation
          {...props}
          companyId={companyId}
          isDisabled={!!stationId && stationSerialNumber}
          {...!!stationId && stationSerialNumber ? {defaultValue: {label: stationSerialNumber}} : {}}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      )
    },
    {
      name: 'robot',
      label: 'Robot',
      component: (props) => (
        <RobotSelect
          {...props}
          companyId={companyId}
          isDisabled={!!robotId && robotSerialNumber}
          {...!!robotId && robotSerialNumber ? {defaultValue: {label: robotSerialNumber}} : {}}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      )
    },
    {
      name: 'date',
      label: 'Date',
      component: (props) => (
        <div className="position-relative">
          <DatePicker
            {...props}
            ref={datePickerRef}
          />
          <ImCross
            size={10}
            onClick={() => datePickerRef.current?.flatpickr?.clear()}
            className="cursor-pointer position-absolute top-50 date-pickr-cancel translate-middle-y"
          />
        </div>
      )
    }
  ]), [stationId, robotId])

  const { filter, FilterComponent } = useFilter({ fields: filterFields })

  const getList = async () => {
    setLoading(true)
    try {
      const srv = companyId ? new Company(companyId) : robotId ? new Robot(robotId) : stationId ? new ChargingStation(stationId) : ChargingStation
      const res = await srv.chargingEvents({filter: {...filter, ids}, page: currentPage, perPage: rowsPerPage, sort})
      setEvents(res.data)
    } catch (e) {
      setEvents(null)
    } finally {
      setLoading(false)
    }
  }

  const columns = useMemo(() => [
      {
        name: 'Robot',
        cell: row => <Link to={`/robot/${row.robot?._id}`}>{row.robot?.serialNumber}</Link>
      },
      {
        name: 'in',
        sortable: true,
        sortField: 'inTimestamp',
        cell: row => formatDateTime(row.inTimestamp, settings?.dateFormat, settings?.timeFormat)
      },
      {
        name: 'out',
        sortable: true,
        sortField: 'out',
        cell: row => formatDateTime(row.outTimestamp, settings?.dateFormat, settings?.timeFormat)
      },
      {
        name: 'battery in',
        sortable: true,
        sortField: 'batteryIn',
        cell: row => `${row.batteryIn} %`
      },
      {
        name: 'battery out',
        sortable: true,
        sortField: 'batteryOut',
        cell: row => `${row.batteryOut} %`
      }
  ], [settings])

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
  }

  useEffect(() => {
    getList()
  }, [robotId, stationId, filter, sort, rowsPerPage, currentPage])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  return (
    <div ref={listRef}>
      <Card>
        <CardHeader className="border-bottom">
          <CardTitle tag="h4">Charging Log</CardTitle>
        </CardHeader>
        <CardBody className="react-dataTable p-0">
          <DataTable
            noHeader
            pagination
            paginationServer
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
            paginationTotalRows={(events?.total || 0)}
            className='react-dataTable'
            columns={columns}
            data={events?.events}
            progressPending={loading}
            progressComponent={<LoadingSpinner />}
            subHeader
            {...(!robotId ? {subHeader: true, subHeaderComponent: FilterComponent} : {})}
            onSort={handleSort}
            sortServer
            expandableRows
            expandOnRowClicked
            expandableRowsComponent={ExpandableTable}
          />
        </CardBody>
        <RefreshButton onClick={getList} loading={loading} listRef={listRef}/>
      </Card>
    </div>
  )
}

export default ChargingEventsList
