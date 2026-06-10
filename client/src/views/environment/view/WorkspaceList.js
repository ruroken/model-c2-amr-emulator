// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect, useMemo} from 'react'
import {Link, useParams} from 'react-router-dom'
import DataTable from 'react-data-table-component'
import { Card, Button, CardTitle, CardHeader } from 'reactstrap'
import {IoCreateOutline, IoMapOutline} from 'react-icons/io5'

import { Pagination, CompanySelect, RefreshButton } from '../../components'
import MapButton from "../components/MapButton"
import AddEditWorkspace from '../../workspace/components/AddEditWorkspace'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"

import { workspacesList } from '../../workspace/store'
import { useDispatch, useSelector } from 'react-redux'
import {useFilter} from "@hooks/useFilter"
import { amIAdmin, isViewOnly } from '@utils'

import '@styles/react/libs/tables/react-dataTable-component.scss'

// ** Styles
import '@styles/base/pages/app-invoice.scss'

const filterFields = [
  {
    name: 'name',
    label: 'Name',
    type: 'input'
  }, {
    name: 'description',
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
    )
  }
]

const WorkspaceList = ({environment}) => {

  const dispatch = useDispatch()
  const store = useSelector(state => state.workspaces)
  const {companyId} = useParams()
  const { filter, FilterComponent } = useFilter({ fields: filterFields })

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState((amIAdmin() && !environment) || companyId ? 20 : 5)
  const [showModal, setShowModal] = useState(false)
  const [selectedWs, setSelectedWs] = useState(null)
  const [sort, setSort] = useState({createdAt: -1})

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
      workspacesList({
        page: currentPage,
        perPage: rowsPerPage,
        ...(environment?._id ? {envId: environment?._id} : companyId ? {companyId} : {}),
        sort,
        filter
        //        q: searchValue
      })
    )
  }
  
  useEffect(() => {
    getList()
  }, [dispatch, currentPage, sort, rowsPerPage, companyId, filter])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  const handleSort = async (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }

  const handleShowModal = (row) => {
    setSelectedWs(row)
    setShowModal(true)
  }

  const columns = useMemo(() => [
    {
      name: 'name',
      sortable: true,
      sortName: 'name',
      cell: row => <Link to={`/workspace/${row._id}`}>{`${row.name}`}</Link>
    },
    {
      name: 'description',
      sortable: true,
      sortName: 'description',
      selector: row => row.description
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
          <IoCreateOutline size={23} className='me-50 cursor-pointer' title="Edit" onClick={() => handleShowModal(row)}/>
        </div>
      )
    }
  ], [companyId, environment])

  return (
    <div>
    <Card>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Workspaces</CardTitle>
        {environment  &&
        <Button color='primary' onClick={() => handleShowModal(null)}>
          Add Workspace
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
        data={store.data || []}
        progressPending={store.loading}
        progressComponent={<LoadingSpinner />}
        {...(amIAdmin() && !environment ? {subHeader:true, subHeaderComponent:FilterComponent} : {})}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
      <AddEditWorkspace
        show={showModal}
        store={{...store, selectedWorkspace: selectedWs}}
        setShow={setShowModal}
        envId={environment?._id}
      />
    </Card>
    </div>
  )
}

export default WorkspaceList
