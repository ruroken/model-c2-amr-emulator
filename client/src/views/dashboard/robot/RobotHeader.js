// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import Chart from "react-apexcharts"
import { Link } from "react-router-dom"
import {Alert, Card, CardBody, Col, Row} from "reactstrap"
import { useSelector } from "react-redux"

import chargingImg from "../../../assets/images/icons/charging.png"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import R2Logo from "../../../assets/images/logo/r2.png"

const RobotHeader = ({id, selectedRobot}) => {
  const { selectedLoading } = useSelector(state => state.robots)

  const options = {
    chart: {
      type: 'radialBar'
    },
    plotOptions: {
      radialBar: {
        hollow: {
          size: '80%',
          imageOffsetY: 35,
          image: !!selectedRobot?.status?.charging && chargingImg,
          imageWidth: 40,
          imageHeight: 40,
          imageClipped: false
        },
        dataLabels: {
          name: {
            show: false
          },
          value: {
            color: '#6d6579',
            fontSize: '3em'
          }
        }
      }
    },
    colors: ['#00df7f'],
    stroke: {
      lineCap: 'round'
    }
  }

  const percents = selectedRobot.status?.battery ? selectedRobot.status?.battery.toFixed(2) * 1 : 0

  return selectedLoading ? <LoadingSpinner/> : !selectedRobot ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load robot information</h4>
      <div className='alert-body'>
        Robot with id: {id}  can not be loaded. Check list of all Companies: <Link to='/robots'>Robots List</Link>
      </div>
    </Alert>
  ) : (
    <Card className="h-100 mh-100">
      <CardBody className="h-100 mh-100 d-flex align-items-start flex-md-column justify-content-center">

        {/*<div className="min-w-150 max-w-50 mh-100 d-flex align-items-center">*/}
          {/*<img className="img-fluid border-1" src={selectedRobot.imageFile || R2Logo} alt="logo"/>*/}
        {/*</div>*/}
        <div className="w-100">
          <h3 className="text-center">Battery Level</h3>
          <Chart options={options} type="radialBar" series={[percents]} height={200}/>
        </div>
      </CardBody>
    </Card>
  )
}

export default RobotHeader
