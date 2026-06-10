// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect } from 'react'

import DataTable from 'react-data-table-component'
import LoadingSpinner from '../../../@core/components/spinner/Loading-spinner'
import {Pagination, RefreshButton} from '../../components'

import { Card, CardHeader, CardTitle, Button } from 'reactstrap'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import {softwareUpdatesList} from '../store'
import { useDispatch, useSelector } from 'react-redux'

import AddEditSoftwareUpdate from '../components/AddEditSoftwareUpdate'
// import {useFilter} from "@hooks/useFilter"
import { formatDate, isViewOnly } from '@utils'
import {IoCreateOutline, IoTrashOutline} from "react-icons/io5"
import {robotmodelsList} from "../../robotmodels/store"
import DeleteSoftwareUpdate from "../components/DeleteSoftwareUpdate"

// ** Styles
import '@styles/base/pages/app-invoice.scss'

// const filterFields = [
//   {name: 'name', label: 'Name', type: 'input'},
//   {name: 'description', label: 'Description', type: 'input'},
//   {
//     name: 'type',
//     label: 'Type',
//     type: 'input',
//     component: (props) => (
//         <TypeSelect
//             {...props}
//             className='react-select'
//             classNamePrefix='select'
//             isClearable={true}
//         />
//     ),
//     isClearable: true
//   }
// ]

const SoftwareUpdateList = () => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.softwareUpdates)
  const { userData: { settings } } = useSelector(state => state.auth)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [showModal, setShowModal] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [showSoftwareUpdateModal, setShowSoftwareUpdateModal] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  // const {filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})

  const handleShowModal = (row, setShowState) => {
    setSelectedItem(row)
    setShowState(true)
  }

  const columns = [
    {
      name: 'Software Update Version',
      sortable: true,
      sortName: 'version',
      cell: row => row.version
    },
    {
      name: 'Update Release',
      sortable: true,
      sortName: 'date',
      cell: row => formatDate(row.date, settings?.dateFormat)
    },
    {
      name: 'Compatible Robots',
      sortable: true,
      sortName: 'robots',
      cell: row => row.robots.join(', ')
    },
    {
      name: 'S3 file path',
      sortable: true,
      sortName: 'file',
      cell: row => row.file
    },
    {
      name: 'Public',
      sortable: false,
      cell: row => (row.public ? 'True' : '')
    },
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
            <IoCreateOutline className='me-50 cursor-pointer' title="Edit" size={23}
                             onClick={() => handleShowModal(row, setShowSoftwareUpdateModal)}/>
            <IoTrashOutline className='me-50 cursor-pointer' title="Delete" size={20}
                            onClick={() => handleShowModal(row, setShowDelete)}/>
          </div>
      )
    }
  ]

  const getList = () => {
    dispatch(
        softwareUpdatesList({
          page: currentPage,
        perPage: rowsPerPage,
        sort
        // filter
      })
    )
  }

  const handleSort = async (column, sortDirection) => {
      setSort({[column.sortName]: (sortDirection === 'desc' ? 1 : -1)})
  }

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((store.total) / prePage)
    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  useEffect(() => {
    getList()
  }, [dispatch, currentPage, sort, rowsPerPage])
  // }, [dispatch, currentPage, sort, rowsPerPage, filter])

  // useEffect(() => {
  //   setCurrentPage(1)
  // }, [filter])

  useEffect(() => {
    dispatch(
        robotmodelsList({ for: 'select' })
    )
  }, [])

  return (
    <div>
      <Card className='overflow-hidden'>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Software Updates</CardTitle>
        <Button color='primary' onClick={() => handleShowModal(null, setShowSoftwareUpdateModal)} disabled={isViewOnly()}>
          New Software Update
        </Button>
      </CardHeader>
      <div className='react-dataTable'>
      <DataTable
        noHeader
        pagination
        paginationServer
        className='react-dataTable table-cell-autoheight'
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
        // subHeader
        // subHeaderComponent={FilterComponent}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
    </Card>

      <AddEditSoftwareUpdate show={showSoftwareUpdateModal} setShow={setShowSoftwareUpdateModal} softwareUpdate={selectedItem}/>

      <DeleteSoftwareUpdate
          softwareUpdate={selectedItem}
          show={showDelete}
          setShow={setShowDelete}
      />
    </div>
  )
}

export default SoftwareUpdateList
