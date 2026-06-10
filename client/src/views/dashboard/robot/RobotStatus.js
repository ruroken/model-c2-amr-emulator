// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import Chart from "react-apexcharts"
import { Link } from "react-router-dom"
import {Alert, Card, CardBody, Col, Row, Table} from "reactstrap"
import { useSelector } from "react-redux"

import chargingImg from "../../../assets/images/icons/charging.png"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import R2Logo from "../../../assets/images/logo/r2.png"
import {useEffect, useState} from "react"
import {robotmodelsList} from "../../robotmodels/store"

const RobotStatus = ({id, selectedRobot}) => {
  const { selectedLoading } = useSelector(state => state.robots)
  const { userData } = useSelector(state => state.auth)

  const [convertedOdometry, setConvertedOdometry] = useState('')

  const measurement = userData?.settings.measurement || 'Metric'
  const formattedHumidity = selectedRobot.status?.humidity ? selectedRobot.status?.humidity * 100 : 0

  const convertMeters = (meters) => {
    const yardsInMeter = 1.09361
    const milesInMeter = 0.000621371
    
    if (!meters) return 'N/A'

    if (measurement === 'Metric') {
      setConvertedOdometry(meters >= 1000 ? `${(meters / 1000).toFixed(2) * 1} km` : `${(meters).toFixed(2) * 1}m`)
      
    } else {
      setConvertedOdometry(meters >= 1000 ? `${(meters * milesInMeter).toFixed(2) * 1} mi` : `${(meters * yardsInMeter).toFixed(2) * 1}yd`)
      
    }
  }

  useEffect(() => {
    convertMeters(selectedRobot?.status?.robot_odometry)
  }, [userData.settings.measurement])

  return selectedLoading ? <LoadingSpinner/> : !selectedRobot ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load robot information</h4>
      <div className='alert-body'>
        Robot with id: {id}  can not be loaded. Check list of all Companies: <Link to='/robots'>Robots List</Link>
      </div>
    </Alert>
  ) : (
      <Card>
        <CardBody>
          <Col className='p-0 mt-xl-0'>
            <Table responsive>
              <tbody>
              {selectedRobot.status?.airQuality && (
                  <tr>
                    <td>Air Quality:</td>
                    <td>{selectedRobot.status?.airQuality}</td>
                  </tr>
              )}
              <tr>
                <td>Humidity:</td>
                <td>{selectedRobot.status?.humidity ? `${formattedHumidity.toFixed(2) * 1}%` : 'N/A' }</td>
              </tr>
              <tr>
                <td>Pressure:</td>
                <td>{selectedRobot.status?.pressure ? `${(selectedRobot.status?.pressure / 100).toFixed(2) * 1} mbar` : 'N/A' }</td>
              </tr>
              <tr>
                <td>Temperature:</td>
                <td>{selectedRobot.status?.temperature ? `${selectedRobot.status?.temperature.toFixed(2) * 1}°` : 'N/A' }</td>
              </tr>
              <tr>
                <td>Odometry:</td>
                <td>{selectedRobot.status?.robot_odometry ? convertedOdometry : 'N/A' }</td>
              </tr>
              </tbody>
            </Table>
          </Col>
        </CardBody>
      </Card>
  )
}

export default RobotStatus
