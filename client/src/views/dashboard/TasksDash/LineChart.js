// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState, useRef, forwardRef} from "react"
import { Card, CardBody, CardTitle } from "reactstrap"
import Chart from "react-apexcharts"
import { DashBoardDateFilter, defaultFilters } from "../DashCompoments"
import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import {convertMeterToFeet} from "../../../utility/Utils"
import {useSelector} from "react-redux"


const LineChart = forwardRef(({ robotId, companyId, title, query = {}, srvMethod = 'tasksDashPoints', isDistance = false }, ref) => {
  const [data, setData] = useState([])
  const [series, setSeries] = useState([])
  const [dates, setDates] = useState([])
  const [filter, setFilter] = useState({ label: 'Last 7 days', value: '7-days', tickAmount: 7 })
  const { userData: { settings } } = useSelector(state => state.auth)

  const options = useMemo(() => ({
    chart: {
      id: title,
      type: 'line',
      stacked: false,
      zoom: {
        type: 'x',
        enabled: true
      },
      toolbar: {
        autoSelected: 'zoom'
      }
    },
    stroke: {
      curve: 'smooth'
    },
    noData: {
      text: 'Loading'
    },
    markers: {
      size: 0
    },
    dataLabels: {
      enabled: false
    },
    colors: isDistance ? ['#434edc'] : ['#ffad4d'],
    xaxis: {
      tickAmount: filter.tickAmount,
      categories: dates.map(item => `${item.split('T')[0]} ${item.split('T')[1].split('.')[0]}`),
      labels: {
        hideOverlappingLabels: true,
        formatter(value) {
          return filter.value !== '24-hours' ? `${new Date(value).toLocaleString('en-US', {month: 'short'})} ${new Date(value).getUTCDate()}` : `${new Date(value).getHours()}:00`
        }
      }
    },
    yaxis: {
      labels: {
        formatter(value) {
          return isDistance ? convertMeterToFeet(value, settings?.measurement) : value
        }
      }
    },
    tooltip: {
        y: {
          title: {
            formatter() {
              return title
            }
          }
        }
    }
  }), [filter, dates, isDistance])
  const getSeries = async () => {
    let isSubscribed = true
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    if (srvMethod && srv[srvMethod]) {
      const res = await srv[srvMethod]({ ...query, period: filter.value })
      if (isSubscribed) {
        setData(res.data)
      }
    }
    return () => { isSubscribed = false }
  }

  useEffect(() => {
    getSeries()
  }, [filter, robotId, companyId, srvMethod])

  useEffect(() => {
    setSeries(data.map(item => item[1]))
    setDates(data.map(item => item[0]))
  }, [data])

  return (
          <div>
            <CardTitle className="d-flex align-items-center justify-content-between">
              <h3 className="mx-1">{title}</h3>
              <DashBoardDateFilter filters={defaultFilters} activeFilter={filter} onChange={setFilter} />
            </CardTitle>
            <Chart
                ref={ref}
                options={options}
                type="line"
                series={[{data: series}]}
                height={400}
            />
          </div>
  )
})

export default LineChart
