// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useCallback, useEffect, useMemo, useRef, useState, Fragment} from "react"
import {Link, useParams} from "react-router-dom"
import {Button, Card, CardHeader, CardTitle, Col, Spinner} from "reactstrap"
import DataTable from 'react-data-table-component'
import {useSelector} from "react-redux"

import { useFilter } from "@hooks/useFilter"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {CompanySelectTypeAhead, RefreshButton, DatePicker, Pagination, PriorityOptions} from "../../components"
import {amIAdmin, objectIdRegex, toTitleCase, splitCamelCase} from "../../../utility/Utils"
import { formatDateTime } from '@utils'
import Company from "../../../services/Company"
import User from "../../../services/User"
import ChangeLog from "../../../services/ChangeLog"
import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const defaultFilters = [
  {
    name: 'username',
    label: 'Username'
  },
  {
    name: 'dateFrom',
    label: 'Date From',
    lg: 2,
    component: props => (
      <DatePicker {...props}/>
    )
  },
  {
    name: 'dateTo',
    label: 'Date To',
    lg: 2,
    component: props => (
      <DatePicker {...props}/>
    )
  }
]

const entityCache = new Map()

const fetchEntity = (srv, id) => {
  const key = `${srv.collection}/${id}`
  if (!entityCache.has(key)) {
    entityCache.set(key, new srv(id).get())
  }
  return entityCache.get(key)
}

const compareKeyWithService = (key) => {
  switch (key) {
    case 'destination':
      return 'Workspace'
    case 'source':
      return 'Workspace'
    case 'currentTask':
      return 'Task'
    case 'preferredChargingStation':
      return 'ChargingStation'
    case 'type':
      return 'TaskType'
    case 'createdBy':
      return 'User'
  }
}

const ExpandableTable =  ({data}) => {
  const { events, ...diff } = data.diff
  const [diffItems, setDiffItems] = useState({})
  const [loading, setLoading] = useState(false)

  const requests = () => {
    return Object.keys(diff).filter(key => key !== '_id').map(async diffKey => {
      if (diffKey === 'priority') {
        return {
          [diffKey]: diff[diffKey].map(el => PriorityOptions.find(pr => pr.value === +el).label)
        }
      }

      if (diffKey === 'disabled') {
        return {
          [diffKey]: diff[diffKey].map(el => (!!el ? 'True' : 'False'))
        }
      }

      if (diffKey === 'routes') {
        return {
          [diffKey]: 'routes'
        }
      }

      if (diffKey === 'waypoints') {
        return {
          [diffKey]: 'waypoints'
        }
      }

      if (diffKey === 'keepOut') {
        return {
          [diffKey]: 'Keep out Zones'
        }
      }

      if (diff[diffKey].length && diff[diffKey]?.every(el => objectIdRegex.test(el))) {
        let srv
        try {
          srv = require(`../../../services/${toTitleCase(diffKey)}`)?.default
        } catch (e) {
          if (compareKeyWithService(diffKey)) {
            srv = require(`../../../services/${compareKeyWithService(diffKey)}`)?.default
          }
        }

        if (srv) {
          const res = await Promise.all(diff[diffKey]?.map(id => fetchEntity(srv, id)))
          return {
            [diffKey]: diff[diffKey].map(id => {
              const {data} = res.find(el => el.data._id === id)
              return !!data && (data.name || data.username || data.serialNumber)
            })
          }
        }
      }

      if (diff[diffKey].length && diff[diffKey].some(el => el !== 0 && /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z/.test(el))) {
        return {
          [diffKey]: diff[diffKey].map(el => formatDateTime(el))
        }
      }

      return {
        [diffKey]: diff[diffKey]
      }
    })
  }

  useEffect(() => {
    setLoading(true)
    Promise.all(requests())
      .then(res => {
        res.forEach(field => setDiffItems(state => ({ ...state, ...field })))
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="expandable-content p-2">
      {loading ? <Spinner size="md" /> : Object.keys(diffItems).map(diffKey => (
        <p key={diffKey}>
          <span className="fw-bold mr-1 text-capitalize">{diffKey.replace(/([a-z](?=[A-Z]))/g, '$1 ')}:</span>
          {Array.isArray(diffItems[diffKey]) && diffItems[diffKey].map((el, i) => (
            <Fragment key={i}>{i > 0 ? <> &rarr; </> : ''}{el}</Fragment>
          ))}
        </p>
      ))}
    </div>
  )
}

const ChangeLogList = ({ userId }) => {
  const [data, setData] = useState({ history: [], total: 0 })
  const [loading, setLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [sort, setSort] = useState({ createdAt: -1 })
  const { id: companyId } = useParams()
  const { userData: { settings } } = useSelector(state => state.auth)

  const columns = useMemo(() => [
    {
      name: 'user',
      sortable: true,
      sortField: 'user.username',
      cell: row => <div className='d-flex flex-column'><span className='fw-bolder'>{row.user?.username}</span><small className='text-truncate text-muted mb-0'>{row.user?.fullname}</small></div>
    },
    {
      name: 'company',
      sortable: true,
      sortField: 'company.name',
      cell: row => <Link to={`/company/${row.company?._id}`}>{row.company?.name}</Link>,
      omit: !!companyId
    },
    {
      name: 'date',
      sortable: true,
      sortField: 'createdAt',
      cell: row => formatDateTime(row.createdAt, settings?.dateFormat, settings?.timeFormat)
    },
    {
      name: 'type',
      sortable: true,
      sortField: 'collectionName',
      cell: row => splitCamelCase(row.collectionName)
    },
    {
      name: 'name',
      cell: row => (
        <Link
          to={`/${row.collectionName?.toLowerCase()}/${row.collectionId}`}
        >
          {row.name}
        </Link>
      )
    }
  ], [companyId, settings])

  const [hasLoaded, setHasLoaded] = useState(false)
  const filterRef = useRef({})

  const fetchData = useCallback(async (page, perPage, sortObj, filterObj) => {
    setLoading(true)
    try {
      const srv = userId ? new User(userId) : companyId ? new Company(companyId) : filterObj.company ? new Company(filterObj.company) : ChangeLog
      const res = await srv.getAllHistory({filter: filterObj, page, perPage, sort: sortObj})
      setData(res.data)
    } catch (e) {
      setData({ history: [], total: 0 })
    } finally {
      setLoading(false)
    }
  }, [userId, companyId])

  const handleLoad = () => {
    setHasLoaded(true)
    setCurrentPage(1)
    fetchData(1, rowsPerPage, sort, filterRef.current)
  }

  const filterFields = useMemo(() => {
    const filterColumns = [...defaultFilters]
    if (userId) filterColumns.shift()
   return  amIAdmin() ? [
     ...filterColumns,
     {
      name: 'company',
      label: 'Company',
      component: props => (
        <CompanySelectTypeAhead {...props} className='react-select' classNamePrefix='select' isClearable={true} onChange={data => props.onChange(Array.isArray(data) ? data[0] : data)}
        />
    )
    }
    ] : filterColumns
  }, [userId])

  const loadButton = (
    <Col lg={2} md={6} className='d-flex flex-column justify-content-end' style={{marginBottom: '3px'}}>
      <Button color='primary' className='w-100' onClick={handleLoad} disabled={loading}>Load</Button>
    </Col>
  )

  const { filter, FilterComponent } = useFilter({ fields: filterFields, actionComponent: loadButton })
  filterRef.current = filter

  const handlePagination = page => {
    const nextPage = page.selected + 1
    setCurrentPage(nextPage)
    if (hasLoaded) fetchData(nextPage, rowsPerPage, sort, filter)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((data.total) / prePage)
    const nextPage = currentPage > pageCount ? pageCount : currentPage
    setRowsPerPage(prePage)
    setCurrentPage(nextPage)
    if (hasLoaded) fetchData(nextPage, prePage, sort, filter)
  }

  const handleSort = (column, sortDirection) => {
    const nextSort = {[column.sortField]: (sortDirection === 'desc' ? 1 : -1)}
    setSort(nextSort)
    if (hasLoaded) fetchData(currentPage, rowsPerPage, nextSort, filter)
  }

  return (
    <div>
      <Card>
        <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Change Log</CardTitle>
        </CardHeader>
        <div className="react-dataTable">
          <DataTable
            pagination
            paginationServer
            className="react-dataTable"
            columns={columns}
            progressPending={loading}
            progressComponent={<LoadingSpinner />}
            data={data.history}
            paginationTotalRows={data.total}
            paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/> }
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            subHeader
            subHeaderComponent={FilterComponent}
            expandableRows
            expandOnRowClicked
            expandableRowsComponent={ExpandableTable}
            onSort={handleSort}
            sortServer
          />
        </div>
        <RefreshButton onClick={handleLoad} loading={loading} />
      </Card>
    </div>
  )
}

export default ChangeLogList
