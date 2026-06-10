// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect, useMemo } from 'react'

// ** Custom Components
import { defaultColumns} from '../components'

import { Card, Button, CardTitle, CardHeader } from 'reactstrap'

// ** Store & Actions
import { usersList } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import AddEditUser from '../components/AddEditUser'
import DeleteUser from "../components/DeleteUser"
import {Pagination, RefreshButton} from '../../components'

import {IoCreateOutline} from 'react-icons/io5'
import {GoArchive} from 'react-icons/go'
import { FaUserPlus } from "react-icons/fa"
import {useFilter} from "@hooks/useFilter"
import { isViewOnly } from "../../../utility/Utils"

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

// ** Expandable table component
const ExpandableTable = ({ data }) => {
  return (
    <div className='expandable-content p-2'>
      <p>
        <span className='fw-bold'>ID:</span> {data._id} <br/>
        <span className='fw-bold'>Last Login:</span> {data.lastLogin ? new Date(data.lastLogin).toLocaleString() : 'Never'}
      </p>
    </div>
  )
}

const filterFields = [
  {name: 'username', label: 'Username', type: 'input'},
  {name: 'fullname', label: 'Full Name', type: 'input'},
  {name: 'email', label: 'Email', type: 'input'}
]

const UsersList = () => {
  const [showModal, setShowModal] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [showStatus, setShowStatus] = useState(false)
  const [sort, setSort] = useState({createdAt: -1})

  const handleShowModal = (user) => {
    setSelectedUserId(user?._id)
    setShowModal(true)
  }

  const handleShowStatus = (user) => {
    setSelectedUserId(user._id)
    setShowStatus(true)
  }
  
  const columns =  useMemo(() => defaultColumns.concat(
    {
      name: 'Company',
      sortable: true,
      sortName: 'company.name',
      cell: row => (row.company?.name)
    }, 
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
              <IoCreateOutline className='me-50 cursor-pointer' title="Edit" size={23}
                               onClick={() => handleShowModal(row)}/>
              {row.disabled ? <FaUserPlus className='me-50 cursor-pointer' title="Status" size={20} onClick={() => handleShowStatus(row)} /> : <GoArchive className='me-50 cursor-pointer' title="Edit" size={23} onClick={() => handleShowStatus(row)} />}
          </div>
      )
    }
  ))

    // ** Store Vars
    const dispatch = useDispatch()
    const store = useSelector(state => state.users)

  const selectedUser = store.data.find(u => u._id === selectedUserId) || null
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const {filter, FilterComponent } = useFilter({ fields: filterFields })

  const getList = () => {
    dispatch(
      usersList({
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

  // ** Function to handle Pagination and get data
  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }
  const handleSort = async (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }


  // ** Function to handle per page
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
        <CardTitle tag='h4'>Users</CardTitle>
        <Button color='primary' onClick={() => handleShowModal(null)} disabled={isViewOnly()}>
          Add User
        </Button>
      </CardHeader>
      <div className='react-dataTable'>
        <DataTable
          noHeader
          pagination
          paginationServer
          className='react-dataTable'
          onSort={handleSort}
          sortServer
          paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination} onChangeRowsPerPage={handlePerPage}/> }
          paginationTotalRows={(store.total)}
          paginationPerPage={rowsPerPage}
          paginationDefaultPage={currentPage}
          columns={columns}
          expandableRows
          expandOnRowClicked
          expandableRowsComponent={ExpandableTable}
          data={store.data}
          subHeader
          progressPending={store.loading}
          progressComponent={<LoadingSpinner />}
          subHeaderComponent={FilterComponent}
        />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
    </Card>
    <AddEditUser show={showModal} setShow={setShowModal} user={selectedUser} />
    <DeleteUser user={selectedUser} setShow={setShowStatus} show={showStatus} listRequest={getList} clearSelectedUser={() => setSelectedUserId(null)}/>
  </div>
  )
}
export default UsersList
