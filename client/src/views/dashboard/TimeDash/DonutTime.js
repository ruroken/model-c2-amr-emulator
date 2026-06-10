// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useMemo, useState} from "react"
import {Card, CardBody, CardHeader, CardSubtitle, CardTitle, Col} from "reactstrap"
import Chart from 'react-apexcharts'

import Robot from "../../../services/Robot"
import Company from "../../../services/Company"
import {secondsToTime} from "../../../utility/Utils"


const DonutTime = ({ robotId, companyId, query = {}, periodTitle }) => {
  const [series, setSeries] = useState([])

  const options = useMemo(() => (
    {
      legend: {
        show: true,
        position: 'bottom'
      },
      labels: [...series.map(el => el.name)],
      noData: {
        text: 'Loading'
      },
      colors: ['#913cf4', '#0eab67', '#3c82c6'],
      dataLabels: {
        enabled: true,
        formatter(val) {
          return `${parseInt(val)}%`
        }
      },
      tooltip: {
        y: {
          formatter(value) {
            return secondsToTime(value)
          }
        }
      },
      plotOptions: {
        pie: {
          donut: {
            labels: {
              show: true,
              name: {
                fontSize: '2rem',
                fontFamily: 'Montserrat'
              },
              value: {
                fontSize: '1rem',
                fontFamily: 'Montserrat',
                formatter(val) {
                  return secondsToTime(val)
                }
              }
            }
          }
        }
      },
      responsive: [
        {
          breakpoint: 992,
          options: {
            chart: {
              height: 380
            }
          }
        },
        {
          breakpoint: 576,
          options: {
            chart: {
              height: 320
            },
            plotOptions: {
              pie: {
                donut: {
                  labels: {
                    show: true
                  }
                }
              }
            }
          }
        }
      ]
    }
    ), [series])

  const getSeries = async () => {
    const srv = robotId ? new Robot(robotId) : new Company(companyId)
    const res = await srv.getTimeAllocation({ ...query })
    setSeries(res.data)
  }

  const reducedData = useMemo(() => {
    return series.map((el) => {
      return el.data.reduce((prev, curr) => prev + curr[1], 0)
    })
  }, [series])

  useEffect(() => {
    getSeries()
  }, [robotId, companyId, query])

  return (
    <Col lg={6} sm={12}>
      <Card>
        <CardHeader className="d-flex flex-column align-items-lg-start">
          <CardTitle tag="h4" className="mb-1">
            {periodTitle} Time Allocation
          </CardTitle>
          <CardSubtitle className="text-muted">
            Spending on various categories
          </CardSubtitle>
        </CardHeader>
        <CardBody>
          <Chart options={options} series={reducedData} type="donut" height={350} />
        </CardBody>
      </Card>
    </Col>
  )
}

export default DonutTime
