// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect, useMemo } from 'react'
import {Link, useParams} from 'react-router-dom'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {Pagination, CompanySelect, RefreshButton} from '../../components'

import { Card, CardTitle, CardHeader, UncontrolledDropdown, DropdownToggle, DropdownMenu, DropdownItem, Button } from 'reactstrap'
import {IoCreateOutline} from 'react-icons/io5'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import { itemsList } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import AddEditItem from '../components/AddEditItem'
import { getShapeHint } from '../components'
import {useFilter} from "@hooks/useFilter"
// ** Styles
import '@styles/base/pages/app-invoice.scss'
import {isViewOnly} from "../../../utility/Utils"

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
      <CompanySelect
        {...props}
        className='react-select'
        classNamePrefix='select'
        isClearable={true}
      />
    ),
    isClearable: true
  }
]

const ItemsList = ({companyId}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.items)
  const { companyId: paramsCompanyId } = useParams()
  const { filter, FilterComponent } = useFilter({ fields: filterFields })

  if (paramsCompanyId === 'all') {
    companyId = null
  } else {
    if (!companyId && paramsCompanyId) {
      companyId = paramsCompanyId
    }
  }

  const [selectedItem, setSelectedItem] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(!companyId ? 20 : 5)
  const [showModal, setShowModal] = useState(false)
  const [sort, setSort] = useState({createdAt: -1})

  const handleShowModal = (row) => {
    setSelectedItem(row)
    setShowModal(true)
  }

  const columns = useMemo(() => [
    {
      name: 'name',
      sortable: true,
      sortName: 'name',
      selector: row => row.name,
      cell: row => <Link to={`/item/${row._id}`}>{`${row.name}`}</Link>
    }, {
      name: 'description',
      sortable: true,
      sortName: 'description',
      selector: row => row.description
    }, {
      name: 'Shape',
      sortable: true,
      sortName: 'shapeHint',
      selector: row => row.shapeHint,
      cell: row => getShapeHint(row).label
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
      name: 'Actions',
      width: '150px',
      cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : 'cursor-pointer'}`}>
          <IoCreateOutline size={23} title="Edit" onClick={() => handleShowModal(row)}/>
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
      itemsList({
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
          <CardTitle tag='h4'>Items</CardTitle>
          {paramsCompanyId === 'all' &&
          <Button color='primary' onClick={() => handleShowModal(null)} disabled={isViewOnly()}>
            Add Item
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
    <AddEditItem show={showModal} setShow={setShowModal} item={selectedItem} companyId={companyId}/>
    </div>
  )
}

export default ItemsList
