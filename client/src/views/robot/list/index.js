// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect } from 'react'
import {Link, useParams} from 'react-router-dom'

// ** Store & Actions
import { robotsList } from '../store'
import { useDispatch, useSelector } from 'react-redux'
import {useFilter} from "@hooks/useFilter"

import { formatDateTime, amIAdmin, isViewOnly } from '@utils'
import { Card, Button, CardTitle, CardHeader } from 'reactstrap'

import DataTable from 'react-data-table-component'
import LoadingSpinner from '../../../@core/components/spinner/Loading-spinner'
import {Pagination, CompanySelectTypeAhead, RefreshButton} from '../../components'

import AddEditRobot from '../components/AddEditRobot'

import { defaultColumns } from '../components'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const filterFields = [
  {
    name: 'serialNumber',
    label: 'Serial Number',
    type: 'input'
  },   {
    name: 'modelName',
    label: 'Model',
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

const RobotList = ({ envId }) => {
  // ** Store Vars
  const dispatch = useDispatch()
  const store = useSelector(state => state.robots)
  const { userData: { settings } } = useSelector(state => state.auth)
  const {isAdvanced, companyId, status} = useParams()

  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState((amIAdmin() && !envId) || companyId ? 20 : 5)
  const [showModal, setShowModal] = useState(false)
  const { filter, FilterComponent } = useFilter({ fields: filterFields })
  const [sort, setSort] = useState({createdAt: -1})
  const isGlobalAdminList = amIAdmin() && !envId && !companyId
  const [serialNumberColumn, ...remainingDefaultColumns] = defaultColumns(settings)
  const qAiColumn = {
    name: 'Q.AI',
    sortable: true,
    sortName: 'status.software_version',
    selector: row => row.status?.software_version || '1.5.0'
  }

  const columns = [
    serialNumberColumn,
    ...(isGlobalAdminList ? [qAiColumn] : []),
    ...remainingDefaultColumns,
    {
      name: 'company',
      sortable: true,
      sortName: 'company.name',
      omit: !amIAdmin(),
      cell: row => (row.company ? (<Link to={`/company/${row.company?._id}`}>{`${row.company?.name}`}</Link>)  : null)
    },
    {
      name: 'environment',
      sortable: true,
      sortName: 'environment.name',
      cell: row => (row.environment ? (<Link to={`/environment/${row.environment?._id}`}>{`${row.environment?.name}`}</Link>)  : null)
    },
    // {
    //   name: 'Current Task',
    //   sortable: true,
    //   sortName: 'currentTask.name.name',
    //   cell: row => (row.currentTask ? (<Link to={`/task/${row.currentTask._id}`}>{`${row.currentTask.name}`}</Link>)  : null)
    // },
    {
      name: 'Last Seen',
      sortable: true,
      sortName: 'lastSeen',
      cell: row => formatDateTime(row.lastSeen, settings?.dateFormat, settings?.timeFormat)
    }
  ]

  const getList = () => {
    dispatch(
      robotsList({
        page: currentPage,
        perPage: rowsPerPage,
        envId,
        companyId,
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

  const handleShowModal = (row) => {
    //setSelectedCompany(row)
    setShowModal(true)
  }

  const handleSort = async (column, sortDirection) => {
    setSort({[column.sortName]: (sortDirection === 'desc' ? -1 : 1)})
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
    <Card>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>Robots</CardTitle>
        {(amIAdmin() && !envId) && <Button color='primary' onClick={() => handleShowModal(null)} disabled={isViewOnly()}>
          Add Robot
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
        data={store.data}
        {...amIAdmin() &&  !envId ? {subHeader:true, subHeaderComponent:FilterComponent} : {}}
      />
      </div>
      <RefreshButton onClick={getList} loading={store.loading}/>
      <AddEditRobot show={showModal} store={store} setShow={setShowModal} />
    </Card>
    </div>
  )
}

export default RobotList
