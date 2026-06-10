// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useState} from "react"
import {Link, useParams} from "react-router-dom"
import {useDispatch, useSelector} from "react-redux"
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardTitle,
  Col,
  Row,
  Table
} from "reactstrap"

import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import AddEditStation from "../components/AddEditStation"
import {loadStation} from "../store"
import ChargingEventsList from "../../chargingEvent/list"
import MapButton from "../../environment/components/MapButton"
import {isViewOnly} from "../../../utility/Utils"


const StationView = () => {
  const [showEdit, setShowEdit] = useState(false)
  const {id} = useParams()
  const store = useSelector(state => state.chargingStation)
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(loadStation(id))
  }, [dispatch])

  return store.selectedLoading ? <LoadingSpinner/> : !store.selectedStation ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Charging Station</h4>
      <div className='alert-body'>
        Charging Station with id: {id} can not be loaded.
      </div>
    </Alert>
  ) : (
    <div>
      <CardTitle tag="h4">Charging Stations &rarr; {store.selectedStation.serialNumber}</CardTitle>
      <Col xs={6}>
        <Card>
          <CardBody>
            <Row>
              <Table responsive>
                <tbody>
                <tr>
                  <td>SerialNumber</td>
                  <td>{store.selectedStation.serialNumber}</td>
                </tr>
                <tr>
                  <td>Description</td>
                  <td>{store.selectedStation.description}</td>
                </tr>
                <tr>
                  <td>Environment</td>
                  <td>
                    <Link
                      to={`/environment/${store.selectedStation.environment?._id}`}>{store.selectedStation.environment?.name}</Link>
                  </td>
                </tr>
                <tr>
                  <td>Robot</td>
                  <td>
                    <Link
                      to={`/robot/${store.selectedStation.robot?._id}`}>{store.selectedStation.robot?.serialNumber}</Link>
                  </td>
                </tr>
                <tr>
                  <td>Position</td>
                  <td>{store.selectedStation.position}</td>
                </tr>
                </tbody>
              </Table>
              <div className='d-flex justify-content-center pt-0 pb-2'>
                <Button className='me-75' color='primary' onClick={() => setShowEdit(true)} disabled={isViewOnly()}>
                  Edit
                </Button>
              </div>
            </Row>
          </CardBody>
        </Card>
      </Col>
      <ChargingEventsList stationId={id} stationSerialNumber={store.selectedStation?.serialNumber}/>
      <AddEditStation
        envId={store.selectedStation.environment?._id}
        station={store.selectedStation}
        setShow={setShowEdit}
        show={showEdit}
      />
    </div>
  )
}

export default StationView
