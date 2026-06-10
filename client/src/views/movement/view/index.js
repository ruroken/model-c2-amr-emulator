// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useState} from "react"
import {useSelector} from "react-redux"
import {Link, useParams} from "react-router-dom"
import {Alert, Card, Button, CardBody, CardTitle, Col, Row, Table} from "reactstrap"

import MovementChunk from "../../../services/MovementChunk"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {convertMeterToFeet, formatDateTime} from "../../../utility/Utils"
import ChunkPositionList from "../components/ChunkPositionList"


const MovementView = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const { id } = useParams()
  const { userData: { settings } } = useSelector(state => state.auth)

  const getData = async () => {
    setLoading(true)
    try {
      const res = await new MovementChunk(id).get()
      setData(res.data)
    } catch (e) {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getData()
  }, [id])

  return loading ? <LoadingSpinner /> : !data ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Movement Chunk</h4>
      <div className='alert-body'>
        Movement Chunk with id: {id} can not be loaded.
      </div>
    </Alert>
  ) : (
    <div>
      <CardTitle tag="h4">Movement Log &rarr; {formatDateTime(data.startDate, settings?.dateFormat, settings?.timeFormat)}</CardTitle>
      <Col xs={6}>
        <Card>
          <CardBody>
            <Row>
              <Table responsive>
                <tbody>
                <tr>
                  <td>ID:</td>
                  <td>{data?._id}</td>
                </tr>
                <tr>
                  <td>Robot:</td>
                  <td><Link to={`/robot/${data?.robot._id}`}>{data?.robot.serialNumber}</Link></td>
                </tr>
                <tr>
                  <td>Company:</td>
                  <td><Link to={`/company/${data?.company?._id}`}>{data?.company?.name}</Link></td>
                </tr>
                <tr>
                  <td>Environment:</td>
                  <td><Link to={`/environment/${data?.environment._id}`}>{data?.environment.name}</Link></td>
                </tr>
                <tr>
                  <td>Movement To</td>
                  <td>{data?.movementTo}</td>
                </tr>
                <tr>
                  <td>Start Date:</td>
                  <td>{formatDateTime(data.startDate, settings?.dateFormat, settings?.timeFormat)}</td>
                </tr>
                <tr>
                  <td>End Date:</td>
                  <td>{formatDateTime(data.endDate, settings?.dateFormat, settings?.timeFormat)}</td>
                </tr>
                <tr>
                  <td>Distance:</td>
                  <td>{convertMeterToFeet(data.dist, settings?.measurement)}</td>
                </tr>
                {data?.movementTo && (
                  <tr>
                  <td>Movement To:</td>
                  <td>{data?.movementTo}</td>
                  </tr>
                  )}
                {data?.elapsedTime && (
                <tr>
                  <td>Elapsed time:</td>
                  <td>{data?.elapsedTime}</td>
                </tr>
                )}
                {data?.avgSpeed && (
                <tr>
                  <td>Average Speed:</td>
                  <td>{data?.avgSpeed} m/s</td>
                </tr>
                )}
                {data?.status && (
                <tr>
                  <td>Status:</td>
                  <td class="text-capitalize">{data?.status}</td>
                </tr>
                )}
                {data?.details && (
                <tr>
                  <td>Details:</td>
                  <td>{data?.details}</td>
                </tr>
                )}
                </tbody>
              </Table>
            </Row>
          </CardBody>
          {/* <div className='d-flex justify-content-center pt-0 pb-2'>
            <Button
                color='primary'
                tag={Link}
                to={`/movement/${data._id}/mapview`}
            >
              View on Map
            </Button>
          </div> */}
        </Card>
      </Col>
      <ChunkPositionList id={id}/>
    </div>
  )
}

export default MovementView
