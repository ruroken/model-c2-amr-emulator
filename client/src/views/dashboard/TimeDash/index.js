// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle, Col } from "reactstrap"
import Chart from "react-apexcharts"

import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import { DashBoardDateFilter } from "../DashCompoments"
import DonutTime from "./DonutTime"
import {secondsToTime} from "../../../utility/Utils"


const AreaChart = ({ robotId, companyId, query = {} }) => {
  const [series, setSeries] = useState([])
  const [filter, setFilter] = useState({ label: 'Last 7 days', value: '7-days', tickAmount: 7 })

  const options = useMemo(() => (
    {
      chart: {
        parentHeightOffset: 0,
        toolbar: {
          show: false
        }
      },
      dataLabels: {
        enabled: false
      },
      stroke: {
        show: false,
        curve: 'straight'
      },
      legend: {
        position: 'top',
        horizontalAlign: 'start'
      },
      noData: {
        text: 'Loading'
      },
      grid: {
        xaxis: {
          lines: {
            show: true
          }
        }
      },
      colors: ['#b4b6bd', '#0a8402', '#74f711'],
      xaxis: {
        type: 'datetime',
        tickAmount: filter.tickAmount,
        labels: {
          formatter(value) {
              if (filter.value !== '24-hours') return `${new Date(value - 1).toLocaleString('en-US', {month: 'short'})} ${new Date(value - 1).getDate()}`
              return `${new Date(value).getHours()}:00`
            }
        }
      },
      yaxis: {
        labels: {
          formatter(value) {
            return secondsToTime(value)
          }
        }
      },
      fill: {
        opacity: 0.5,
        type: 'solid',
        colors: ['#b4b6bd', '#0a8402', '#74f711'],
        shadeIntensity: 0
      },
      tooltip: {
        shared: false
      }
    }
  ), [filter])

  const getSeries = async () => {
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    const res = await srv.getTimeAllocation({ ...query, period: filter.value })
    setSeries(res.data)
  }

  useEffect(() => {
    getSeries()
  }, [robotId, companyId, filter])

  return (
    <>
      <Card>
        <CardHeader className="d-flex justify-content-between align-items-center">
          <CardTitle tag="h4">
            Robot Time Allocation
          </CardTitle>
          <DashBoardDateFilter onChange={setFilter} activeFilter={filter}/>
        </CardHeader>
        <CardBody>
          <Chart type="area" options={options} series={series} height={400}/>
        </CardBody>
      </Card>
    </>
  )
}

const TimeDash = ({ robotId, companyId, query = {} }) => {
  return (
    <div>
      <AreaChart robotId={robotId} companyId={companyId} query={query} />
      <Col className="d-flex justify-content-between pl-0 gap-1">
        <DonutTime companyId={companyId} robotId={robotId} periodTitle="Weekly" query={{period: '7-days'}}/>
        <DonutTime companyId={companyId} robotId={robotId} periodTitle="Monthly" query={{period: '30-days'}}/>
      </Col>
    </div>
  )
}

export default TimeDash
