// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import React, {useState, useEffect, useRef} from "react"
import {Card, CardTitle, CardHeader, CardBody, Input} from "reactstrap"
import {useDispatch, useSelector} from "react-redux"
import PerfectScrollbar from 'react-perfect-scrollbar'

import {serverlogsList} from "../store"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {formatDateTime} from '@utils'
import {RenderText} from "../components"
import {RefreshButton} from "../../components"

import '@styles/base/pages/app-invoice.scss'
import '@styles/react/libs/tables/react-dataTable-component.scss'

const logsLimit = [1000, 5000, 10000]

const ServerLogs = () => {
  const [logsAmount, setLogsAmount] = useState(logsLimit[0])
  const store = useSelector(state => state.serverlogs)
  const { userData: { settings } } = useSelector(state => state.auth)
  const dispatch = useDispatch()

  // ** Ref
  const shadowRef = useRef(null)

  const getList = () => {
    dispatch(
      serverlogsList({
        limit: logsAmount
      })
    )
  }

  useEffect(() => {
    getList()
  }, [dispatch, logsAmount])

  // ** Scroll Menu
  const scrollMenu = container => {
    if (shadowRef && container.scrollTop > 0) {
      if (!shadowRef.current.classList.contains('d-block')) {
        shadowRef.current.classList.add('d-block')
      }
    } else {
      if (shadowRef.current.classList.contains('d-block')) {
        shadowRef.current.classList.remove('d-block')
      }
    }
  }

  return store.loading ? <LoadingSpinner /> : (
    <div>
      <Card className='overflow-hidden'>
        <CardHeader className='border-bottom'>
          <CardTitle tag='h4'>Server Console Logs</CardTitle>
        </CardHeader>
        <Card className="server-logs-bg mx-2 mb-2 height-500">
          <CardBody className="overflow-auto pr-0">
            {/* Vertical container Shadow */}
            <div className='shadow-bottom' ref={shadowRef}></div>
            {/* Perfect Scrollbar */}
            <PerfectScrollbar
                className='main-menu-content'
                options={{ wheelPropagation: false }}
                onScrollY={container => scrollMenu(container)}
            >
            <div>
              {store.data.map((log, index) => (
                  <RenderText key={`log-${index}`} status={log.level} text={`${formatDateTime(log.dateTime, settings?.dateFormat, settings?.timeFormat)} - ${JSON.stringify(log.message)}`}/>
              ))}
            </div>
            </PerfectScrollbar>
          </CardBody>
        </Card>

        <div className='d-flex align-items-center justify-content-end mb-1 mx-1'>
          <label htmlFor='rows-per-page'>Show</label>
          <Input
              type='select'
              id='rows-per-page'
              value={logsAmount}
              onChange={(e) => setLogsAmount(parseInt(e.target.value))}
              className='form-control width-100 mx-50'
          >
            {logsLimit.map((limit, index) => (
                <option key={`limit-${index}`} value={limit}>{limit}</option>
            ))}
          </Input>
        </div>

        <RefreshButton onClick={getList} loading={store.loading}/>
      </Card>
    </div>
  )
}

export default ServerLogs
