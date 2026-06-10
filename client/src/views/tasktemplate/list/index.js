// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect, useMemo} from 'react'
import {Link, useParams} from 'react-router-dom'

import DataTable from 'react-data-table-component'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {Pagination, CompanySelect, RefreshButton, TaskTypeSelect} from '../../components'

import {Card, CardTitle, CardHeader, Button} from 'reactstrap'
import { FaShareAlt } from "react-icons/fa"
import {IoCreateOutline, IoTrashOutline} from 'react-icons/io5'

import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

import {taskTemplatesList} from '../store'
import {useDispatch, useSelector} from 'react-redux'

import AddEditTaskTemplate from '../components/AddEditTaskTemplate'
import DeleteTaskTemplate from '../components/DeleteTaskTemplate'
import AddTaskFromTemplate from "../components/AddTaskFromTemplate"
import {amIAdmin, isViewOnly} from "../../../utility/Utils"

import {useFilter} from "@hooks/useFilter"
// ** Styles
import '@styles/base/pages/app-invoice.scss'

const filterFields = [
  {
    name: 'name',
    label: 'Name',
    type: 'input'
  }, {
    name: 'ttypeId',
    label: 'Task Type',
    type: 'other',
    component: (props) => (
      <TaskTypeSelect
        {...props}
        className='react-select'
        classNamePrefix='select'
        isClearable={true}
      />
    )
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

const TaskTemplatesList = ({companyId}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.tasktemplate)

  const {companyId: paramsCompanyId} = useParams()
  const {filter, FilterComponent} = useFilter({fields: filterFields})

  const [selectedItem, setSelectedItem] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(amIAdmin && !companyId ? 20 : 5)
  const [showModal, setShowModal] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [showNewTask, setShowNewTask] = useState(false)
  const [sort, setSort] = useState({createdAt: -1})

  const handleShowModal = (row, setShowState) => {
    setSelectedItem(row)
    setShowState(true)
  }

  const columns = useMemo(() => [
    {
      name: 'name',
      sortable: true,
      sortName: 'name',
      //selector: row => row.name,
      cell: row => row.name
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
      name: 'Type',
      sortable: true,
      sortName: 'type.name',
      selector: row => row.type?.name
    },
    {
      name: 'Source',
      selector: row => (
         <>
             {row.source?.environment !== null && (
                 <>
                     <Link to={`/environment/${row.source?.environment?._id}`}>{row.source?.environment?.name} </Link>
                     &rarr;
                 </>
             )}
           <Link to={`/workspace/${row.source?._id}`}> {row.source?.name}</Link>
         </>
      )
    },
    {
      name: 'Destination',
      selector: row => (
          <>
              {row.destination?.environment !== null && (
                  <>
                      <Link to={`/environment/${row.destination?.environment?._id}`}>{row.destination?.environment?.name} </Link>
                      &rarr;
                  </>
              )}
              <Link to={`/workspace/${row.destination?._id}`}> {row.destination?.name}</Link>
          </>
      )
    },
    {
      name: 'Item',
      sortable: true,
      sortName: 'item.name',
      selector: row => row.item?.name
    },
    {
      name: 'Actions',
      width: '150px',
      cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
            <IoCreateOutline className='me-50 cursor-pointer' title="Edit" size={23}
                             onClick={() => handleShowModal(row, setShowModal)}/>
            <IoTrashOutline className='me-50 cursor-pointer' title="Delete" size={20}
                            onClick={() => handleShowModal(row, setShowDelete)}/>
            <FaShareAlt className='me-50 cursor-pointer' title="New Task from Template" size={20}
                        onClick={() => handleShowModal(row, setShowNewTask)}/>
          </div>
      )
    }
  ], [])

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
      taskTemplatesList({
        page: currentPage,
        perPage: rowsPerPage,
        companyId: paramsCompanyId === 'all' ? null : companyId || paramsCompanyId,
        sort,
        filter
        //        q: searchValue
      })
    )
  }

  useEffect(() => {
    getList()
  }, [dispatch, currentPage, rowsPerPage, sort, filter, companyId, paramsCompanyId])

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
          <CardTitle tag='h4'>Task Templates</CardTitle>
          <Button color='primary' onClick={() => handleShowModal(null, setShowModal)} disabled={isViewOnly()}>
            Add Task Template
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
            progressPending={store.loading}
            progressComponent={<LoadingSpinner/>}
            data={store.data || []}
            {...(paramsCompanyId === 'all' ? {subHeader: true, subHeaderComponent: FilterComponent} : {})}
          />
        </div>
        <RefreshButton onClick={getList} loading={store.loading}/>
      </Card>

      <AddEditTaskTemplate
        show={showModal}
        taskTemplate={selectedItem}
        setShow={setShowModal}
        companyId={companyId || paramsCompanyId}
      />

      <DeleteTaskTemplate
        templateId={selectedItem?._id}
        setShow={setShowDelete}
        show={showDelete}
        listRequest={getList}
      />

      <AddTaskFromTemplate
        taskTemplate={selectedItem}
        setShow={setShowNewTask}
        show={showNewTask}
      />
    </div>
  )
}

export default TaskTemplatesList
