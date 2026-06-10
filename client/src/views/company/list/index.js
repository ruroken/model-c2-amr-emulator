// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

// ** Store & Actions
import { companiesList } from '../store'
import { useDispatch, useSelector } from 'react-redux'
import {useFilter} from "@hooks/useFilter"

import { Card, Button, CardTitle, CardHeader } from 'reactstrap'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {Pagination, RefreshButton} from '../../components'
import AddEditCompany from '../components/AddEditCompany'
import { amIAdmin, isViewOnly } from "../../../utility/Utils"

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'


const CompanyMiniView = ({ company }) => {  
  return (
    <div className='d-flex flex-column'>
      <span className='fw-bolder'>
      <Link to={`/company/${company._id}`}>{`${company.name}`}</Link>
      </span>
      <div className='d-flex' >
      {company.hasRobots && 'Robots '}
      {company.hasCarts && 'Carts'}
      </div>
    </div>
  )
}

const columns = [
  {
    name: 'name',
    sortable: true,
    sortName: 'name',
    selector: row => row.name,
    cell: row => <CompanyMiniView company={row} />  
  }, {
    name: 'address',
    sortable: true,
    sortName: 'address',
    selector: row => row.address
  }, {
    name: 'contact name',
    sortable: true,
    sortName: 'contact_name',
    selector: row => row.contact_name
  }, {
    name: 'contact email',
    sortable: true,
    sortName: 'email',
    selector: row => row.email
  }, {
    name: 'contact phone',
    sortable: true,
    sortName: 'phone',
    selector: row => row.phone
  }
]

const filterFields = [
  {name: 'name', label: 'Company Name', type: 'input'},
  {name: 'address', label: 'Address', type: 'input'},
  {name: 'comments', label: 'Comments', type: 'input'},
  {name: 'contact_name', label: 'Contact Name', type: 'input'},
  {name: 'email', label: 'Contact Email', type: 'input'},
  {name: 'phone', label: 'Contact Phone', type: 'input'}
]

const CompanyList = () => {
  // ** Store Vars
  const dispatch = useDispatch()
  const store = useSelector(state => state.companies)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(amIAdmin() ? 20 : 5)
  const [showModal, setShowModal] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState(null)
  const {filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})

  const handleShowModal = (row) => {
    setSelectedCompany(row)
    setShowModal(true)
  }
  
  const getList = () => {
    dispatch(
      companiesList({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter
      })
    )
  }

  useEffect(() => {
    getList()
  }, [dispatch, currentPage, sort, rowsPerPage, filter])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  const handleSort = async (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }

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

  return (
    <div>
    <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Companies</CardTitle>
        <Button color='primary' onClick={() => handleShowModal(null)} disabled={isViewOnly()}>
          Add Company
        </Button>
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
        data={store.data}
        progressPending={store.listLoading}
        progressComponent={<LoadingSpinner/>}
        subHeader
        subHeaderComponent={FilterComponent}
      />
      <AddEditCompany show={showModal} setShow={setShowModal} />
      </div>
      <RefreshButton onClick={getList} loading={store.listLoading}/>
    </Card>
    </div>
  )
}

export default CompanyList
