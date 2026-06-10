// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect, useMemo, useState } from "react"
import {Link, useParams} from "react-router-dom"
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle
} from "reactstrap"

import DataTable from 'react-data-table-component'
import { useDispatch, useSelector } from "react-redux"
import {IoCreateOutline} from 'react-icons/io5'

import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {CompanySelect, Pagination, RefreshButton} from "../../components"
import AddEditStation from "../components/AddEditStation"
import MapButton from "../../environment/components/MapButton"

import { stationList } from "../store"
import { amIAdmin, isViewOnly } from "@utils"
import { useFilter } from "@hooks/useFilter"

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const filterFields = [
  {
    name: 'serialNumber',
    label: 'Serial Number',
    type: 'input'
  },
  {
    name: 'description',
    label: 'Description',
    type: 'input'
  },
  {
    name: 'companyId',
    label: 'Company',
    type: 'other',
    component: (props) => (
      <CompanySelect
        {...props}
        className='react-select'
        classNamePrefix='select'
        isClearable={true}
      />
    )
  }
]

const StationsList = ({ envId }) => {
  const { companyId } = useParams()
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState((amIAdmin() && !envId) || companyId ? 20 : 5)
  const [showAddEdit, setShowAddEdit] = useState(false)
  const [selectedStation, setSelectedStation] = useState(null)
  const { filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})

  const store = useSelector(state => state.chargingStation)
  const dispatch = useDispatch()

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil(store.total / prePage)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const getList = () => {
    dispatch(stationList({
      envId,
      companyId,
      page: currentPage,
      perPage: rowsPerPage,
      sort,
      filter
    }))
  }

  const handleEditModal = (row) => {
    setSelectedStation(row)
    setShowAddEdit(true)
  }

  const handleSort = async (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }


  useEffect(() => {
    getList()
  }, [envId, currentPage, sort, rowsPerPage, dispatch, filter])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  const columns = useMemo(() => [
    {
      name: 'serial number',
      sortable: true,
      sortName: 'serialNumber',
      selector: row => row.serialNumber,
      cell: row => <Link to={`/stations/${row._id}`}>{row.serialNumber}</Link>
    },
    {
      name: 'description',
      sortable: true,
      sortName: 'description',
      selector: row => row.description,
      cell: row => row.description
    },
    {
      name: 'company',
      omit: !!companyId,
      cell: row => <Link to={`/company/${row.environment?.company?._id}`}>{row.environment?.company?.name}</Link>
    },
    {
      name: 'environment',
      sortable: true,
      sortName: 'environment.name',
      cell: row => <Link to={`/environment/${row.environment?._id}`}>{row.environment?.name}</Link>
    },
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
        <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
          <IoCreateOutline size={23} className='me-50 cursor-pointer' title="Edit" onClick={() => handleEditModal(row)}/>
        </div>
      )
    }
    ], [companyId])

  return (
    <div>
      <Card>
        <CardHeader className="border-bottom">
          <CardTitle tag="h4">Charging Stations</CardTitle>
          {!!envId && (
            <Button color="primary" onClick={() => setShowAddEdit(true)}>
              Add Charging Station
            </Button>
          )}
        </CardHeader>
        <CardBody className="react-dataTable p-0">
          <DataTable
            noHeader
            pagination
            paginationServer
            className='react-dataTable'
            columns={columns}
            onSort={handleSort}
            sortServer
            paginationComponent={(props) => (
              <Pagination
                {...props}
                rowsPerPage={rowsPerPage}
                onChangePage={handlePagination}
                onChangeRowsPerPage={handlePerPage}
              />
            )}
            paginationTotalRows={(store.total || 0)}
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            data={store.data || []}
            progressPending={store.loading}
            progressComponent={<LoadingSpinner />}
            {...(amIAdmin() && !envId ? {subHeader: true, subHeaderComponent: FilterComponent} : {})}
          />
        </CardBody>
        <RefreshButton onClick={getList} loading={store.loading}/>
      </Card>
      <AddEditStation
        envId={envId}
        station={selectedStation}
        show={showAddEdit}
        setShow={setShowAddEdit}
      />
    </div>
  )
}

export default StationsList
