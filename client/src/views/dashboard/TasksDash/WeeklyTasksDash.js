// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import {Card, CardBody, CardHeader, CardTitle} from "reactstrap"
import Chart from "react-apexcharts"
import Robot from "../../../services/Robot"
import Company from "../../../services/Company"


const colors = ['#b9b3f8', '#aba4f6', '#9d95f5', '#8f85f3', '#8176f2', '#7367f0']
const getColorRanges = (data) => {
  const max = Math.max(...data.reduce((prev, curr) => [...prev, ...curr.data.map(e => e.y)], []))
  const isMaxGreater = max >= colors.length
  const rangesCount = isMaxGreater ? colors.length : max
  const rangeSize = isMaxGreater ? Math.ceil(max / rangesCount) : 1
  const ranges = []
  for (let i = 0; i < rangesCount; i++) {
    const from = i * rangeSize
    const to = from + rangeSize
    ranges.push({
      from: from + (i > 0 && rangeSize > 1 ? 1 : 0),
      to,
      name: `${from}-${to}`,
      color: colors[i]
    })
  }
  return ranges
}

const WeeklyTasksDash = ({ robotId, companyId, query = {} }) => {
  const [series, setSeries] = useState([])

  const options = useMemo(() => ({
    chart: {
      parentHeightOffset: 0,
      toolbar: {
        show: false
      }
    },
    plotOptions: {
      heatmap: {
        enableShades: false,
        colorScale: {
          ranges: [...getColorRanges(series)]
        }
      }
    },
    dataLabels: {
      enabled: false
    },
    legend: {
      position: 'bottom'
    },
    grid: {
      padding: {
        top: -20
      }
    },
    noData: {
      text: 'Loading'
    },
    xaxis: {
      labels: {
        show: false
      },
      axisBorder: {
        show: false
      },
      axisTicks: {
        show: false
      }
    }
  }), [series])

  const getSeries = async () => {
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    const res = await srv.tasksWeeklyStats({ ...query })
    setSeries(res.data)
  }

  useEffect(() => {
    getSeries()
  }, [])

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle tag='h4'>Weekly Task Statistics</CardTitle>
        </CardHeader>
        <CardBody>
          <Chart options={options} series={series} type='heatmap' height={350} />
        </CardBody>
      </Card>
    </div>
  )
}

export default WeeklyTasksDash
