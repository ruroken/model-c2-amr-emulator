// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Card, CardTitle, CardHeader, Button} from 'reactstrap'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'
import {CompanySelect, Pagination, RefreshButton} from "../../components"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import ServiceScheduleModal from "../components/ServiceScheduleModal"
import DeleteServiceSchedule from "../components/DeleteServiceSchedule"
import DataTable from "react-data-table-component"
import {useDispatch, useSelector} from "react-redux"
import {useEffect, useMemo, useState} from "react"
import {useFilter} from "@hooks/useFilter"
import {IoCreateOutline, IoTrashOutline} from "react-icons/io5"
import {Link} from "react-router-dom"
import { serviceScheduleList } from '../store'
import { isViewOnly } from "../../../utility/Utils"

const customStyles = {
  cells: {
    style: {
      '& p': {
        marginBottom: 0
      }
    }
  }
}

const filterFields = [
  {
    name: 'name',
    label: 'Name',
    type: 'input'
  }, {
    name: 'robot',
    label: 'Robot Model',
    type: 'input'
  }, {
    name: 'intervalTime',
    label: 'Service Interval',
    type: 'input'
  }
]

const ServiceLogList = () => {
  // ** Store Vars
  const dispatch = useDispatch()
  const store = useSelector(state => state.serviceschedule)

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [selectedItem, setSelectedItem] = useState(null)
  const [showServiceScheduleModal, setShowServiceScheduleModal] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const { filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})

  const getList = () => {
    dispatch(serviceScheduleList({
      page: currentPage,
      perPage: rowsPerPage,
      robot: filter.robot || null,
      name: filter.name || null,
      intervalTime: filter.intervalTime || null,
      sort
    }))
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

  const handleShowModal = (row, setShowState) => {
    setSelectedItem(row)
    setShowState(true)
  }

  const columns = useMemo(() => [
    {
      name: 'Name',
      sortable: true,
      sortName: 'name',
      selector: row => row.name,
      cell: row => <Link to={`/service/${row._id}`}>{`${row.name}`}</Link>
    }, {
      name: 'Robot Model',
      sortable: true,
      sortName: 'robot',
      selector: row => row.robot
    }, {
      name: 'Service Interval',
      sortable: true,
      sortName: 'intervalTime',
      selector: row => row.intervalTime
    }, {
      name: 'Interval Type',
      sortable: true,
      sortName: 'intervalType',
      selector: row => row.intervalType
    }, {
      name: 'Recurrent',
      sortable: true,
      sortName: 'recurrent',
      selector: row => (row.recurrent ? 'Yes' : 'No')
    },
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
            <IoCreateOutline className='me-50 cursor-pointer' title="Edit" size={23}
                             onClick={() => handleShowModal(row, setShowServiceScheduleModal)}/>
            <IoTrashOutline className='me-50 cursor-pointer' title="Delete" size={20}
                            onClick={() => handleShowModal(row, setShowDelete)}/>
          </div>
      )
    }
  ], [])

  return (
      <div>
        <Card className='overflow-hidden'>
          <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Service Schedule</CardTitle>
          <Button color='primary' onClick={() => handleShowModal(null, setShowServiceScheduleModal)} disabled={isViewOnly()}>
            Add Service Schedule
          </Button>
        </CardHeader>
        <div className='react-dataTable'>
          <DataTable
            noHeader
            pagination
            paginationServer
            className='react-dataTable'
            columns={columns}
            data={store.data}
            customStyles={customStyles}
            onSort={handleSort}
            sortServer
            paginationComponent={(props) => <Pagination {...props} rowsPerPage={rowsPerPage} onChangePage={handlePagination}
              onChangeRowsPerPage={handlePerPage}/>}
            paginationTotalRows={(store.total || 0)}
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            progressPending={store.loading}
            progressComponent={<LoadingSpinner />}
            subHeader={true}
            subHeaderComponent={FilterComponent}
          />
        </div>
        <RefreshButton onClick={getList} loading={store.loading}/>
      </Card>

      <ServiceScheduleModal
        serviceSchedule={selectedItem}
        show={showServiceScheduleModal}
        setShow={setShowServiceScheduleModal}
      />

      <DeleteServiceSchedule
        serviceSchedule={selectedItem}
        show={showDelete}
        setShow={setShowDelete}
      />
    </div>
  )
}

export default ServiceLogList
