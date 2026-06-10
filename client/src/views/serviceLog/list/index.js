// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import {Button, Card, CardHeader, CardTitle} from "reactstrap"
import DataTable from 'react-data-table-component'
import {Link, useParams} from "react-router-dom"

import {useFilter} from "@hooks/useFilter"
import {
  CompanySelect,
  Pagination,
  RefreshButton,
  RequestCategorySelect,
  RobotSelect
} from "../../components"
import AddEditRequest from '../components/AddEditRequest'
import DeleteRequest from '../components/DeleteRequest'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import Company from "../../../services/Company"
import ServiceRequest from "../../../services/ServiceRequest"
import { amIAdmin, formatDate, isViewOnly } from '@utils'

import '@styles/base/pages/app-invoice.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'
import {IoCreateOutline, IoTrashOutline} from "react-icons/io5"
import {useSelector} from "react-redux"


const ExpandableTable = ({data}) => {
  return (
    <div className='expandable-content p-2'>
      <p>
        <span className='fw-bold'>Description:</span> {data.description}
      </p>
    </div>
  )
}

const ServiceRequestsList = () => {
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [loading, setLoading] = useState(false)
  const [sort, setSort] = useState({createdAt: -1})
  const [requests, setRequests] = useState({})
  const [selectedItem, setSelectedItem] = useState(null)
  const [showAddEditModal, setShowAddEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const { userData: { settings } } = useSelector(state => state.auth)
  const { companyId } = useParams()

  const filterFields = useMemo(() => (
    [
      {
        name: 'robotId',
        label: 'Robot',
        type: 'other',
        component: (props) => (
          <RobotSelect
            {...props}
            companyId={companyId}
            className='react-select'
            classNamePrefix='select'
            isClearable={true}
          />
        ),
        isClearable: true
      },
      {
        name: 'companyId',
        label: 'Company Name',
        type: 'other',
        component: props => (
          <CompanySelect
            {...props}
            className='react-select'
            classNamePrefix='select'
            isClearable={true}
            isDisabled={companyId}
          />
        )
      },
      {
        name: 'category',
        label: 'Request Category',
        type: 'other',
        component: (props) => (
          <RequestCategorySelect
            {...props}
            className='react-select'
            classNamePrefix='select'
            isClearable={true}
          />
        ),
        isClearable: true
      }
    ]
  ), [companyId])

  const {filter, FilterComponent, clearFilter} = useFilter({fields: filterFields})

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((requests.total) / prePage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const handleShowModal = (row, setShowState) => {
    setSelectedItem(row)
    setShowState(true)
  }

  const columns = useMemo(() => [
    {
      name: 'Company',
      sortable: true,
      sortField: 'company.name',
      omit: !!companyId,
      cell: row => <Link to={`/company/${row.company?._id}`}>{row.company?.name}</Link>
    },
    {
      name: 'Environment',
      cell: row => <Link to={`/environment/${row.robot?.environment?._id}`}>{row.robot?.environment?.name}</Link>
    },
    {
      name: 'Robot ID',
      sortable: true,
      sortField: 'robot.serialNumber',
      cell: row => <Link to={`/robot/${row.robot?._id}`}>{row.robot?.serialNumber}</Link>
    },
    {
      name: 'Request Category',
      sortable: true,
      sortField: 'category',
      cell: row => row.category
    },
    {
      name: 'Service Date',
      sortable: true,
      sortField: 'date',
      cell: row => formatDate(row.date, settings?.dateFormat)
    },
    {
      name: 'Actions',
      width: '110px',
      cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
            <IoCreateOutline
                className='me-25 cursor-pointer'
                title="Edit"
                size={23}
                onClick={() => handleShowModal(row, setShowAddEditModal)}
            />
            <IoTrashOutline
                className='cursor-pointer'
                title="Delete"
                size={20}
                onClick={() => handleShowModal(row, setShowDeleteModal)}
            />
          </div>
      )
    }
  ], [companyId])

  const getList = async () => {
    setLoading(true)
    try {
      const srv = companyId ? new Company(companyId) : ServiceRequest
      const res = await srv.getServiceRequests({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter
      })

      // const serviceRequests = res.data.serviceRequests.map((item) => ({
      //   category: item.category,
      //   description: item.description,
      //   type: item.type,
      //   robot: {
      //     serialNumber: item.robot.serialNumber,
      //     environment: item?.robot?.environment?.name || ''
      //   },
      //   company: {
      //     name: item?.company?.name || ''
      //   }
      // }))

      setRequests(res.data)
    } catch (e) {
      console.log(e)
      setRequests(null)
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (column, sortDirection) => {
    setSort({[column.sortField]: (sortDirection === 'desc' ? 1 : -1)})
  }

  useEffect(() => {
    getList()
  }, [currentPage, rowsPerPage, filter, sort])

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  return (
    <div>
      <Card>
        <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Service Log</CardTitle>
          {amIAdmin() && <Button color='primary' onClick={() => handleShowModal(null, setShowAddEditModal)} disabled={isViewOnly()}>
            Add Service Entry
          </Button>
          }
        </CardHeader>
        <div className='react-dataTable p-0'>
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
                onChangeRowsPerPage={handlePerPage}/>
            )}
            paginationTotalRows={(requests?.total || 0)}
            className='react-dataTable'
            columns={columns}
            data={(requests?.serviceRequests || [])}
            progressPending={loading}
            progressComponent={<LoadingSpinner/>}
            expandableRows
            expandOnRowClicked
            expandableRowsComponent={ExpandableTable}

            subHeader
            subHeaderComponent={FilterComponent}
            onSort={handleSort}
            sortServer
          />
        </div>
        <RefreshButton onClick={getList} loading={loading}/>

        {showAddEditModal && (
        <AddEditRequest show={showAddEditModal} setShow={setShowAddEditModal} requestData={selectedItem} setRequests={setRequests} />
        )}

        {showDeleteModal && (
        <DeleteRequest show={showDeleteModal} setShow={setShowDeleteModal} requestId={selectedItem._id} setRequests={setRequests} />
        )}
      </Card>
    </div>
  )
}

export default ServiceRequestsList
