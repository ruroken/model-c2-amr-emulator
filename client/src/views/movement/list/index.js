// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useRef, useState} from "react"
import {Link, useParams} from "react-router-dom"
import {useSelector} from "react-redux"
import {Card, CardHeader, CardTitle} from "reactstrap"
import {ImCross} from "react-icons/im"
import DataTable from 'react-data-table-component'

import {useFilter} from "@hooks/useFilter"
import {CompanySelectTypeAhead, DatePicker, Pagination, RefreshButton, RobotSelect} from "../../components"
import MapButton from "../../environment/components/MapButton"
import {convertMeterToFeet, formatDateTime} from "../../../utility/Utils"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import Environment from "../../../services/Environment"
import MovementChunk from "../../../services/MovementChunk"
import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'


const MovementList = ({ robotId, companyId, envId }) => {
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [sort, setSort] = useState({startDate: -1})
  const [data, setData] = useState({total: 0, movementChunks: []})
  const dateFromRef = useRef(null)
  const dateToRef = useRef(null)
  const { userData: { settings, role } } = useSelector(state => state.auth)

  const { companyId: companyIdParams } = useParams()

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((data.total) / prePage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
  }

  const filterFields = useMemo(() => [
    {
      name: 'robotId',
      label: 'Robot',
      component: (props) => (
        <RobotSelect
          {...props}
          isDisabled={!!robotId}
          companyId={companyId || companyIdParams}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
        />
      )
    },
    {
      name: 'companyId',
      label: 'Company',
      omit: !!companyId || !!companyIdParams,
      component: (props) => (
        <CompanySelectTypeAhead
          {...props}
          isDisabled={!!companyId || companyIdParams}
          className='react-select'
          classNamePrefix='select'
          isClearable={true}
          onChange={data => props.onChange(Array.isArray(data) ? data[0] : data)}
        />
      )
    },
    {
      name: 'dateFrom',
      label: 'Date From',
      component: props => (
        <div className="position-relative">
          <DatePicker
            {...props}
            ref={dateFromRef}
          />
          <ImCross
            size={10}
            onClick={() => dateFromRef.current?.flatpickr?.clear()}
            className="cursor-pointer position-absolute top-50 date-pickr-cancel translate-middle-y"
          />
        </div>
      )
    },
    {
      name: 'dateTo',
      label: 'Date To',
      component: props => (
        <div className="position-relative">
          <DatePicker
            {...props}
            ref={dateToRef}
          />
          <ImCross
            size={10}
            onClick={() => dateToRef.current?.flatpickr?.clear()}
            className="cursor-pointer position-absolute top-50 date-pickr-cancel translate-middle-y"
          />
        </div>
      )
    }
  ], [robotId, companyId, envId])

  const { filter, FilterComponent } = useFilter({ fields: filterFields })

  const getData = async () => {
    setLoading(true)
    try {
      const srv = robotId ? new Robot(robotId) : companyId || companyIdParams ? new Company(companyId || companyIdParams) : envId ? new Environment(envId) : MovementChunk
      const res = await srv.movementChunks({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter
      })
      setData(res.data)
    } catch (e) {
      setData({total: 0, movementChunks: []})
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getData()
  }, [robotId, companyId, envId, filter, sort, rowsPerPage, currentPage])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  const columns = useMemo(() => [
    {
      name: 'Date',
      sortable: true,
      sortField: 'startDate',
      cell: row => <Link to={`/movement/${row._id}`}>{formatDateTime(row.startDate, settings?.dateFormat, settings?.timeFormat)}</Link>
    },
    {
      name: 'Robot',
      sortable: true,
      sortField: 'robot.serialNumber',
      omit: !!robotId,
      cell: row => <Link to={`/robot/${row.robot?._id}`}>{row.robot?.serialNumber}</Link>
    },
    {
      name: 'Company',
      sortable: true,
      sortField: 'company.name',
      omit: !!companyId || !!companyIdParams,
      cell: row => <Link to={`/company/${row.company?._id}`}>{row.company?.name}</Link>
    },
    {
      name: 'Environment',
      sortable: true,
      sortField: 'environment.name',
      omit: !!envId,
      cell: row => <Link to={`/environment/${row.environment?._id}`}>{row.environment?.name}</Link>
    },
    {
      name: 'Movement To',
      sortable: true,
      sortField: 'movementTo',
      cell: row => row.movementTo
    },
    {
      name: 'Status',
      sortable: true,
      sortField: 'status',
      cell: row => <span class="text-capitalize">{row.status}</span>
    }
    // {
    //   name: 'Distance',
    //   sortable: true,
    //   sortField: 'dist',
    //   cell: row => convertMeterToFeet(row.dist, settings?.measurement)
    // },
    // {
    //   name: 'Actions',
    //   width: '150px',
    //   cell: row => (
    //     <div className="column-action">
    //       <MapButton env={row.environment} pathname={`/movement/${row._id}/mapview`} />
    //     </div>
    //   )
    // }
  ], [robotId, companyId, envId, settings])

  return (
    <div>
      <Card>
        <CardHeader className="border-bottom">
          <CardTitle tag="h4">Movements Log</CardTitle>
        </CardHeader>
        <div className="react-dataTable">
          <DataTable
            noHeader
            pagination
            paginationServer
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            paginationComponent={(props) => (
              <Pagination
                {...props}
                rowsPerPage={rowsPerPage}
                onChangePage={handlePagination}
                onChangeRowsPerPage={handlePerPage}
              />
            )}
            paginationTotalRows={(data.total || 0)}
            className='react-dataTable'
            columns={columns}
            progressPending={loading}
            progressComponent={<LoadingSpinner/>}
            data={data.movementChunks}
            subHeader
            subHeaderComponent={FilterComponent}
            onSort={handleSort}
            sortServer
          />
        </div>
        <RefreshButton onClick={getData} loading={loading}/>
      </Card>
    </div>
  )
}

export default MovementList
