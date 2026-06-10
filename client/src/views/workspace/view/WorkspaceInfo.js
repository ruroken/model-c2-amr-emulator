
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from 'react'
import {Card, CardBody, CardText, Row, Col, Button, Table, Input, Label, Progress} from 'reactstrap'
import { Link } from 'react-router-dom'

import AddEditWorkspace from '../components/AddEditWorkspace'
import MapButton from "../../environment/components/MapButton"
import {isViewOnly} from "../../../utility/Utils"

const Info = ({ws}) => {
//  console.log(ws)
  return (
    <div>
    <Table responsive>
    <tbody>
      <tr>
        <td>Name</td>
        <td>{ws.name}</td>
      </tr>
      <tr>
        <td>Description</td>
        <td>{ws.description}</td>
      </tr>
      <tr>
        <td>Areas</td>
        <td>{ws.areas?.length || 0}</td>
      </tr>
      <tr>
        <td >Environment:</td>
        <td>{ ws.environment && <Link to={`/environment/${ws.environment._id}`}>{ws.environment.name}</Link> } </td>
      </tr>
      <tr>
        <td >Company:</td>
        <td>{ ws.environment?.company && <Link to={`/company/${ws.environment.company._id}`}>{ws.environment.company.name}</Link> } </td>
      </tr>
    </tbody>
    </Table>
    </div>
  )
}


const EnvInfo = ({store}) => {
  const ws = store.selectedWorkspace
  const [showEdit, setShowEdit] = useState(false)
  return ws !== null ? (
    <Card>
      <CardBody>
      <Col className='p-0 mt-xl-0'>
        <Info ws={ws} />
      </Col>
      </CardBody>
      <div className='d-flex justify-content-center align-items-center pt-0 pb-2'>
        <Button className='me-75' color='primary' onClick={() => setShowEdit(true)} disabled={isViewOnly()}>
          Edit
        </Button>
      </div>
      <AddEditWorkspace show={showEdit} setShow={setShowEdit} store={store} />
    </Card>
  ) : null
}

export default EnvInfo
