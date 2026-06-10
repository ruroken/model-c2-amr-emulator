// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useContext, useEffect, useMemo, useRef, useState} from "react"
import Chart from 'react-apexcharts'
import Flatpickr from 'react-flatpickr'
import { Calendar } from 'react-feather'
import { Card, CardHeader, CardTitle, CardBody } from 'reactstrap'
import { useSelector } from "react-redux"

import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import {formatTime, secondsToTime} from "../../../utility/Utils"
import { ThemeColors } from "../../../utility/context/ThemeColors"


const ChargingBatteryDash = ({ robotId, companyId, query = {} }) => {
  const [series, setSeries] = useState({data: [], total: 0})
  const { userData: { settings } } = useSelector(state => state.auth)
  const { colors } = useContext(ThemeColors)

  const options = useMemo(() => (
    {
    chart: {
      parentHeightOffset: 0,
      type: 'line',
      toolbar: {
        show: false
      }
    },
    xaxis: {
      type: 'category',
      categories: series.data.map(el => el.x || 0),
      labels: {
        hideOverlappingLabels: true,
        formatter(value) {
          return formatTime(value, settings?.timeFormat)
        }
      }
    },
      yaxis: {
        tooltip: {
          enabled: true
        }
      },
    grid: {
      xaxis: {
        lines: {
          show: true
        }
      }
    },
    plotOptions: {
      candlestick: {
        wick: {
          useFillColor: false
        }
      },
      bar: {
        columnWidth: `40%`
      }
    },
    tooltip: {
      custom({dataPointIndex, w}) {
        const data = w.config.series[0].data[dataPointIndex]
        return `
            <div class="bg-white rounded-1 p-1">
            Robot: <b>${data.robot?.serialNumber}</b><br>
            ${data.station?.serialNumber}<br>
            Battery In: ${data.y[3]}%<br>
            Battery Out: ${data.y[0]}%<br>
            Duration: ${secondsToTime(((new Date(data.outTimestamp).getTime() - new Date(data.inTimestamp).getTime()) / 1000))}
              
            
            </div>
          `
      }
    }
  }), [settings, colors, series])

  const getSeries = async () => {
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    const res = await srv.getChargingBatteryDash(query)
    setSeries(res.data)
  }

  useEffect(() => {
    getSeries()
  }, [robotId, companyId])

  return (
    <Card>
      <CardHeader className='d-flex align-items-start justify-content-start'>
        <div>
          <CardTitle className='mb-50' tag='h4'>
            Charging Statistics
          </CardTitle>
          <p className='mb-0'>Total Cost of Charge: ${series.total.toFixed(2)}</p>
        </div>
      </CardHeader>
      <CardBody className="charging-battery-dash">
        <Chart options={options} series={[{data: series.data}]} type='candlestick' height={400} />
      </CardBody>
    </Card>
  )
}

export default ChargingBatteryDash
