// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Card, CardBody, Table, CardTitle, Row, Col, Alert, Button} from 'reactstrap'

// ** Styles
import '@styles/base/pages/app-invoice.scss'
import React, {useState, useEffect} from "react"
import ServiceScheduleModal from "../components/ServiceScheduleModal"
import {useParams} from "react-router-dom"
import { getServiceSchedule } from '../store'
import {useDispatch, useSelector} from "react-redux"
import { isViewOnly } from "../../../utility/Utils"

const ServiceScheduleView = () => {
  const { id } = useParams()
  const dispatch = useDispatch()
  const store = useSelector(state => state.serviceschedule)
  const [showEdit, setShowEdit] = useState(false)
  const isLoaded = true

  useEffect(() => {
    dispatch(getServiceSchedule({id}))
  }, [dispatch])

  return !isLoaded ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Service Schedule</h4>
      <div className='alert-body'>
        Service Schedule with id: {store?.selectedServiceSchedule?._id} can not be loaded.
      </div>

    </Alert>
  ) : (
    <div>
      <CardTitle tag='h4'>Service Schedule &rarr; {store?.selectedServiceSchedule?.name}</CardTitle>
      <Row>
        <Col xs='6'>
          <Card>
            <CardBody>
              <Col className="p-0 mt-xl-0">
                <Table responsive >
                  <tbody>
                  <tr>
                    <td>Robot Model</td>
                    <td colSpan={2}>{store?.selectedServiceSchedule?.robot}</td>
                  </tr>
                  <tr>
                    <td>Name</td>
                    <td colSpan={2}>{store?.selectedServiceSchedule?.name}</td>
                  </tr>
                  <tr>
                    <td>Service Interval</td>
                    <td colSpan={2}>{store?.selectedServiceSchedule?.intervalTime}</td>
                  </tr>
                  <tr>
                    <td>Interval Type</td>
                    <td colSpan={2}>{store?.selectedServiceSchedule?.intervalType}</td>
                  </tr>
                  <tr>
                    <td>Recurrent</td>
                    <td colSpan={2}>{store?.selectedServiceSchedule?.recurrent ? 'Yes' : 'No'}</td>
                  </tr>
                  <tr>
                    <td>Instructions</td>
                    <td colSpan={2} dangerouslySetInnerHTML={{__html: store?.selectedServiceSchedule?.instructions}} />
                  </tr>
                  </tbody>
                </Table>


                <div className="d-flex justify-content-center pt-0 pb-2 mt-1">
                  <Button color="primary" onClick={() => setShowEdit(true)} disabled={isViewOnly()}>Edit</Button>
                </div>
              </Col>
            </CardBody>

            <ServiceScheduleModal
              serviceSchedule={store.selectedServiceSchedule}
              show={showEdit}
              setShow={setShowEdit}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default ServiceScheduleView
