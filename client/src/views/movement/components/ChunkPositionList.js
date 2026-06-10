// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import {useSelector} from "react-redux"
import {Card, CardHeader, CardTitle} from "reactstrap"
import DataTable from 'react-data-table-component'
import {Pagination, RefreshButton} from "../../components"
import {convertMeterToFeet, formatDateTime} from "../../../utility/Utils"
import MovementChunk from "../../../services/MovementChunk"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import '@styles/react/libs/react-select/_react-select.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'


const ChunkPositionList = ({ id }) => {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState({ total: 0, positions: [] })
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(5)
  const { userData: { settings } } = useSelector(state => state.auth)

  const handlePagination = page => {
    setCurrentPage(page.selected + 1)
  }

  const getData = async () => {
    setLoading(true)
    try {
      const res = await new MovementChunk(id).getPositions({
        page: currentPage,
        perPage: rowsPerPage
      })
      setData(res.data)
    } catch (e) {
      setData({ total: 0, positions: [] })
    } finally {
      setLoading(false)
    }
  }

  const handlePerPage = e => {
    const prePage = parseInt(e.target.value)
    const pageCount = Math.ceil((data.positions.length) / prePage)

    if (currentPage > pageCount) setCurrentPage(pageCount)
    setRowsPerPage(prePage)
  }

  const columns = useMemo(() => [
    {
      name: 'Date',
      cell: row => formatDateTime(row.date, settings?.dateFormat, settings?.timeFormat)
    },
    {
      name: 'X',
      cell: row => (Math.round(row.x * 100) / 100).toFixed(2)
    },
    {
      name: 'Y',
      cell: row => (Math.round(row.y * 100) / 100).toFixed(2)
    },
    {
      name: 'Distance',
      cell: row => convertMeterToFeet(row.dist, settings.measurement)
    }
  ], [settings])

  useEffect(() => {
    getData()
  }, [id, rowsPerPage, currentPage])

  return (
    <div>
      <Card>
        <CardHeader className="border-bottom">
          <CardTitle tag="h4">Movement Details</CardTitle>
        </CardHeader>
        <div className="react-dataTable">
          <DataTable
            noHeader
            pagination
            paginationServer
            paginationPerPage={rowsPerPage}
            paginationDefaultPage={currentPage}
            paginationTotalRows={data.total}
            paginationComponent={(props) => (
              <Pagination
                {...props}
                rowsPerPage={rowsPerPage}
                onChangePage={handlePagination}
                onChangeRowsPerPage={handlePerPage}
              />
            )}
            className='react-dataTable'
            columns={columns}
            progressPending={loading}
            progressComponent={<LoadingSpinner />}
            data={data.positions}
          />
        </div>
        <RefreshButton onClick={getData} loading={loading}/>
      </Card>
    </div>
  )
}

export default ChunkPositionList
