// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import {useSelector} from "react-redux"
import Chart from 'react-apexcharts'
import { Card, CardBody, CardHeader, CardTitle } from "reactstrap"

import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import {convertMeterToFeet, weekDays} from "../../../utility/Utils"


const WeeklyDistance = ({ robotId, companyId, query = {} }) => {
  const { userData: { settings } } = useSelector(state => state.auth)
  const [series, setSeries] = useState([])
  const [dates, setDates] = useState([])

  const getSeries = async () => {
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    const res = await srv.getDistancePoints({ ...query, period: '7-days' })
    setSeries(res.data)
    setDates(res.data.map(d => d[0]))
  }

  const options = useMemo(() => ({
    chart: {
      parentHeightOffset: 0,
      toolbar: {
        show: false
      }
    },
    plotOptions: {
      bar: {
        barHeight: '30%',
        borderRadius: [5],
        borderRadiusApplication: 'end',
        horizontal: true
      }
    },
    noData: {
      text: 'Loading'
    },
    colors: ['#00daf0'],
    dataLabels: {
      enabled: false
    },
    xaxis: {
      categories: dates,
      tickAmount: series.length,
      labels: {
        formatter(value) {
          return convertMeterToFeet(value, settings?.measurement)
        }
      }
    },
    yaxis: {
      labels: {
        formatter(value) {
          return weekDays[new Date(value).getUTCDay()]?.slice(0, 3).toUpperCase() || +value.toFixed(2)
        }
      }
    },
    tooltip: {
      x: {
        formatter(value) {
          return weekDays[new Date(value).getUTCDay()]?.slice(0, 3).toUpperCase() || +value.toFixed(2)
        }
      },
      y: {
        title: {
          formatter() {
            return 'Distance Traveled'
          }
        },
        formatter(value) {
          return convertMeterToFeet(value, settings?.measurement)
        }
      }
    }
  }), [series, dates])

  useEffect(() => {
    getSeries()
  }, [robotId, companyId])

  return (
    <Card>
      <CardHeader>
        <CardTitle tag="h4">
          Distance Traveled Weekly
        </CardTitle>
      </CardHeader>
      <CardBody>
        <Chart options={options} series={[{data: series.map(s => s[1])}]} type="bar" height={400}/>
      </CardBody>
    </Card>
  )
}

export default WeeklyDistance
