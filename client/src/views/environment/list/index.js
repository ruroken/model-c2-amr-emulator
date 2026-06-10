// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect, useMemo } from 'react'
import {Link, useParams} from 'react-router-dom'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {Pagination, CompanySelectTypeAhead, RefreshButton} from '../../components'

import { Card, Button, CardTitle, CardHeader } from 'reactstrap'
import {IoCreateOutline, IoMapOutline} from 'react-icons/io5'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { environmentsList } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import AddEditEnv from '../components/AddEditEnv'
import MapButton from "../components/MapButton"
import {useFilter} from "@hooks/useFilter"
import {amIAdmin, isViewOnly} from "../../../utility/Utils"
// ** Styles
import '@styles/base/pages/app-invoice.scss'

const filterFields = [
  {
    name: 'name',
    label: 'Name',
    type: 'input'
  },   {
    name: 'descr',
    label: 'Description',
    type: 'input'
  }, {
    name: 'companyId',
    label: 'Company',
    type: 'other',
    component: (props) => (
      <CompanySelectTypeAhead
        {...props}
        className='react-select'
        classNamePrefix='select'
        isClearable={true}
        onChange={data => props.onChange(Array.isArray(data) ? data[0] : data)}
      />
    ),
    isClearable: true
  }
]

const EnvList = ({companyId}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.environments)
  const { companyId: paramsCompanyId } = useParams()
  const { filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})

  if (paramsCompanyId === 'all') {
    companyId = null
  } else {
    if (!companyId && paramsCompanyId) {
      companyId = paramsCompanyId
    }
  }

  const [selectedEnv, setSelectedEnv] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState((amIAdmin() && !companyId) || paramsCompanyId ? 20 : 5)
  const [showModal, setShowModal] = useState(false)

  const handleShowModal = (row) => {
    setSelectedEnv(row)
    setShowModal(true)
  }

  const columns = useMemo(() => [
    {
      name: 'name',
      sortable: true,
sortName: 'name',
      //selector: row => row.name,
      cell: row => <Link to={`/environment/${row._id}`}>{`${row.name}`}</Link>
    }, {
      name: 'description',
      sortable: true,
      sortName: 'description',
      selector: row => row.description
      //cell: row => <Link to={`/environment/${row._id}`}>{`${row.description}`}</Link>
    }, 
    {
      name: 'Company',
      winWidth: `100px`,
      sortable: true,
      sortName: 'company.name',
      cell: row => (
        <Link to={`/company/${row.company?._id}`}>{row.company?.name}</Link>
      ),
      omit: paramsCompanyId !== 'all'
    },
    {
      name: 'Map Version',
      sortable: true,
      sortName: 'mapVersion',
      selector: row => row.mapVersion
    },
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
        <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
          <IoCreateOutline size={23} className='me-50 cursor-pointer' title="Edit" onClick={() => handleShowModal(row)}/>
        </div>
      )
    }
  ])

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
      environmentsList({
        page: currentPage,
        perPage: rowsPerPage,
        companyId,
        sort,
        filter
        //        q: searchValue
      })
    )
  }
  //console.log(store)
  useEffect(() => {
    getList()
  }, [dispatch, currentPage, sort, rowsPerPage, filter])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  const handleSort = async (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }

  return (
    <div>
    <Card>
        <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Environments</CardTitle>
          {paramsCompanyId !== 'all' &&
          <Button color='primary' onClick={() => handleShowModal(null)} disabled={isViewOnly()}>
            Add Environment
          </Button>
          }
        </CardHeader>
      <div className='react-dataTable'>
      <DataTable
        noHeader
        pagination
        paginationServer
        className='react-dataTable'
        columns={columns}
        onSort={handleSort}
        sortServer
        paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/>}
        paginationTotalRows={(store.total || 0)}
        paginationPerPage={rowsPerPage}
        paginationDefaultPage={currentPage}
        progressPending={store.loading}
        progressComponent={<LoadingSpinner />}
        data={store.data || []}
        {...(paramsCompanyId === 'all' ? {subHeader:true, subHeaderComponent: FilterComponent} : {})}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
    </Card>
    <AddEditEnv show={showModal} setShow={setShowModal} env={selectedEnv} companyId={companyId}/>
    </div>
  )
}

export default EnvList
