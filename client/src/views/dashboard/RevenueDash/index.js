// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useContext, useEffect, useMemo, useState} from "react"
import {
  Card,
  CardTitle,
  Col,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Row,
  UncontrolledButtonDropdown
} from "reactstrap"
import Chart from 'react-apexcharts'

import {defaultFilters, graphFilters} from "../DashCompoments"
import Company from "../../../services/Company"
import Robot from "../../../services/Robot"
import {ThemeColors} from "../../../utility/context/ThemeColors"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"


const CostDash = ({ companyId, robotId }) => {
  const [filter, setFilter] = useState({ label: 'Last 7 days', value: '7-days', tickAmount: 7 })
  const [hoursRounded, setHoursRounded] = useState(graphFilters[0])
  const [loading, setLoading] = useState(false)
  const [costSeries, setCostSeries] = useState({
    earning: { name: 'Earning', data: [] },
    profit: { name: 'Profit', data: [] },
    expense: { name: 'Expense', data: [] }
  })
  const profit = costSeries?.profit.data?.reduce((prev, curr) => prev + curr[1], 0)?.toFixed(2) || 0

  const { colors } = useContext(ThemeColors)

  const earningExpenseOptions = useMemo(() => ({
    chart: {
      type: 'bar',
      stacked: true,
      toolbar: { show: false }
    },
    grid: {
      yaxis: {
        lines: { show: false }
      }
    },
    legend: {
      show: false
    },
    xaxis: {
      categories: costSeries.earning?.data.map(d => `${d[0].split('T')[0]} ${d[0].split('T')[1].split('.')[0]}`) || [],
      tickAmount: filter.tickAmount,
      labels: {
        formatter(value) {
          return filter.value !== '24-hours' ? `${new Date(value).toLocaleString('en-US', {month: 'short'})} ${new Date(value).getUTCDate()}` : `${new Date(value).getHours()}:00`
        },
        style: {
          colors: '#b9b9c3',
          fontSize: '0.86rem'
        }
      },
      axisTicks: {
        show: false
      },
      axisBorder: {
        show: false
      }
    },
    yaxis: {
      labels: {
        formatter(value) {
          return `$${value.toFixed(2)}`
        },
        style: {
          colors: '#b9b9c3',
          fontSize: '0.86rem'
        }
      }
    },
    dataLabels: {
      enabled: false
    },
    colors: [colors.primary.main, colors.warning.main],
    plotOptions: {
      bar: {
        columnWidth: '17%',
        borderRadius: [5]
      },
      distributed: true
    }
  }), [filter, costSeries])

  const earningOptions = useMemo(() => ({
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      type: 'line',
      sparkline: { enabled: true }
    },
    stroke: {
      curve: 'smooth',
      dashArray: [0, 5],
      width: [2]
    },
    colors: [colors.primary.main],
    tooltip: {
      enabled: false
    }
  }), [colors])

  const getSeries = async () => {
    setLoading(true)
    try {
      const srv = companyId ? new Company(companyId) : robotId ? new Robot(robotId) : null
      if (srv) {
        const res = await srv.getProfit({period: filter.value, forDashboard: true, type: 'movement', hoursRounded: hoursRounded.value})
        setCostSeries(res.data)
      }
    } catch (error) {

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getSeries()
  }, [companyId, robotId, filter, hoursRounded])

  return (
    <div>
      <Card className='card-revenue-budget'>
        <Row className='mx-0'>
          <Col className='revenue-report-wrapper' md='9' xs='12'>
            <div className='d-sm-flex justify-content-between align-items-center mb-3'>
              <Row className="flex-grow-1">
                <Col xs={2}>
                  <CardTitle className='mb-50 mb-sm-0' >ROI Graph</CardTitle>
                </Col>

                <Col xs={2}>
                  <UncontrolledButtonDropdown>
                  <DropdownToggle className='budget-dropdown' outline color='primary' size='sm' caret>
                    {hoursRounded.label}
                  </DropdownToggle>
                  <DropdownMenu>
                    {graphFilters.map(f => (
                        <DropdownItem className='w-100' key={f.value} onClick={() => setHoursRounded(f)}>
                          {f.label}
                        </DropdownItem>
                    ))}
                  </DropdownMenu>
                </UncontrolledButtonDropdown>
                </Col>
              </Row>
              <div className='d-flex align-items-center'>
                <div className='d-flex align-items-center me-2'>
                  <span className='bullet bullet-primary me-50 cursor-pointer'></span>
                  <span>Savings</span>
                </div>
                {/*<div className='d-flex align-items-center'>*/}
                {/*  <span className='bullet bullet-warning me-50 cursor-pointer'></span>*/}
                {/*  <span>Expense</span>*/}
                {/*</div>*/}
              </div>
            </div>
            <Chart
                id='revenue-report-chart'
                type='bar'
                height='300'
                options={earningExpenseOptions}
                series={[
                  {
                    name: 'Earning',
                   // group: 'earningExpense',
                    data: costSeries.earning?.data?.map(e => e[1]) || []
                  }
                  // {
                  //   name: 'Expenses',
                  //   group: 'earningExpense',
                  //   data: costSeries.expense.data.map(e => e[1])
                  // }
                ]}
            />
          </Col>
          <Col className='budget-wrapper' md='3' xs='12'>
            <UncontrolledButtonDropdown>
              <DropdownToggle className='budget-dropdown' outline color='primary' size='sm' caret>
                {filter.label}
              </DropdownToggle>
              <DropdownMenu>
                {defaultFilters.map(f => (
                  <DropdownItem className='w-100' key={f.value} onClick={() => setFilter(f)}>
                    {f.label}
                  </DropdownItem>
                ))}
              </DropdownMenu>
            </UncontrolledButtonDropdown>
            <h2 className="mb-25">
              {profit < 0 ? 'Loss' : 'Cost Savings'}:<br/>
              {loading ? <LoadingSpinner /> : <span className={`${profit < 0 ? 'text-danger' : ''}`}>${profit}</span>}
            </h2>
            <Chart id='budget-chart' type='line' height='80' options={earningOptions} series={[{data: costSeries.profit.data?.map(el => el[1])}]} />
          </Col>
        </Row>
      </Card>
    </div>
  )
}

export default CostDash
