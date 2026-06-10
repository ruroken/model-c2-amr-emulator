// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import { Card, CardBody, CardHeader, CardTitle } from "reactstrap"
import { useHistory } from "react-router-dom"
import { useSelector } from "react-redux"
import Chart from "react-apexcharts"

import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import { DashBoardDateFilter } from "../DashCompoments"
import { amIAdmin } from "../../../utility/Utils"


const ChargingDash = ({ robotId, companyId, query = {} }) => {
  const [series, setSeries] = useState([])
  const [filter, setFilter] = useState({ label: 'Last 7 days', value: '7-days', tickAmount: 7 })
  const { userData } = useSelector(state => state.auth)
  const history = useHistory()
  const handleMarkerClick = (i) => {
    const ids = series[i][1]?.join(',')
    const url = `${amIAdmin() ? '' : `/company/${userData.company?._id}`}/charging-events?ids=${ids}`
    history.push(url)
  }

  const options = useMemo(() => ({
    chart: {
      events: {
        click(event, context, config) {
          const { dataPointIndex } = config
          if (dataPointIndex > -1) {
            handleMarkerClick(dataPointIndex)
          }
        }
      },
      zoom: {
        enabled: true,
        type: 'xy'
      },
      parentHeightOffset: 0,
      toolbar: {
        show: false
      }
    },
    grid: {
      xaxis: {
        lines: {
          show: true
        }
      }
    },
    legend: {
      position: 'top',
      horizontalAlign: 'start'
    },
    colors: ['#7367f0'],
    markers: {
      discrete: series.map((el, i) => (el[1]?.length === 0 ? { seriesIndex: 0, dataPointIndex: i, size: 0 } : null)).filter(Boolean)
    },
    xaxis: {
      type: 'datetime',
      ...filter.value === '24-hours' ? {tickAmount: series?.length - 1} : {},
      labels: {
        hideOverlappingLabels: true,
        formatter(value) {
          if (filter.value !== '24-hours') return `${new Date(value - 1).toLocaleString('en-US', {month: 'short'})} ${new Date(value - 1).getDate()}`
          return `${new Date(value).getHours()}:00`
        }
      }
    },
    yaxis: {
      labels: {
        formatter(value) {
          return value
        }
      }
    },
    tooltip: {
      shared: false,
      intersect: true,
      y: {
        title: {
          formatter() {
            return 'Charging events'
          }
        }
      }
    }
  }), [filter, series])

  // 224: Save assignment user to task events on startAt ?
  // 224: On task create startAt - currentTime
  // 232: x - only date (no matter duration). y - batteryLevel
  const getSeries = async () => {
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    const res = await srv.getChargingPoints({ ...query, period: filter.value })
    setSeries(res.data)
  }

  useEffect(() => {
    getSeries()
  }, [robotId, companyId, filter])

  // Questions:
  // #224 - Put time calendar (like visual clock): style native dropdown
  // #231 - Open modal with list or redirect to page with charging events list (new page with charging events list)
  // #232 - x is date and y is charging start and end (x and y units)
  // x - when started. y - batteryIn and batteryOut
  return (
    <div >
      <Card>
        <CardHeader className="d-flex justify-content-between">
          <CardTitle tag="h4">Charging Events</CardTitle>
          <DashBoardDateFilter onChange={setFilter} activeFilter={filter} />
        </CardHeader>
        <CardBody>
          <Chart options={options} type="scatter" series={[{data: series.map(([time, ids]) => [time, ids.length])}]} height={400}/>
        </CardBody>
      </Card>
    </div>
  )
}

export default ChargingDash
