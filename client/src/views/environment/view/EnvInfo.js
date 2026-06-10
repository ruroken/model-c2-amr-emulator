
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from 'react'
import {Card, CardBody, Row, Col, Button, Table, Input, Label, Progress} from 'reactstrap'
import { Link } from 'react-router-dom'

import { Download, Upload, Map } from 'react-feather'
import AddEditEnv from '../components/AddEditEnv'
import { viewEnvironmentMap, downloadEnvironmentMap, uploadEnvironmentMap } from '../store'
import { useDispatch } from 'react-redux'
import { amIAdmin, isViewOnly } from '@utils'
import MapButton from "../components/MapButton"

const Info = ({env, store}) => {
  const [disableButtons, setDisableButtons] = useState(false)
  const [transferPercentage, setTransferPercentage] = useState(0)
  const dispatch = useDispatch()

  const onProgress = (progressEvent) => {
    const { loaded, total } = progressEvent

    const percent = Math.floor((loaded * 100) / total)
    //console.log(loaded, total, percent)
    if (percent < 101) {
      setTransferPercentage(percent)
    }
  }

  const onStart = () => setDisableButtons(true)
  const onFinish = () => {
    setTransferPercentage(100)
    setTimeout(() => {
      setTransferPercentage(0)
      setDisableButtons(false)
    }, 1000)
  }

  const dispatchParams = {
    envId: env._id, 
    onStart,
    onProgress, 
    onFinish
  }

  const viewMap = () => {
    dispatch(viewEnvironmentMap(dispatchParams))
  }

  const downloadMap = () => {
    dispatch(downloadEnvironmentMap(dispatchParams))
  }

  const uploadMap = (e) => {
    const file =  e.target.files[0]

    dispatch(uploadEnvironmentMap({...dispatchParams, file}))
  }

  return (
    <div>
    <Table responsive>
    <tbody>
      <tr>
        <td>Name</td>
        <td>{env.name}</td>
      </tr>
      <tr>
        <td>Description</td>
        <td>{env.description}</td>
      </tr>
      <tr>
        <td >Company:</td>
        <td>{ env.company && <Link to={`/company/${env.company._id}`}>{env.company.name}</Link> } </td>
      </tr>
      {amIAdmin() && <tr>
        <td >Map:</td>
        <td>
          <div>
            <span className='me-2'>Version: {env?.mapVersion || 0}</span>
            <Button tag={Label} className='mb-50 me-75' size='sm' color='primary' disabled={disableButtons || isViewOnly()}>
              <Upload size={15}/>
              <Input type='file'  hidden onChange={uploadMap} />
            </Button>
            <Button className='mb-50 me-75' color='primary' size='sm' onClick={downloadMap} disabled={!env.mapFile || disableButtons || isViewOnly()} >
              <Download size={15} />
            </Button>
          </div>
          {transferPercentage > 0 && (
            <Row>
              <Col>
                <Progress
                    value={transferPercentage}
                    striped={false}
                >
                {`${transferPercentage}%`}
                </Progress>
              </Col>
              {/* <div className="col-auto">
                  <span
                      className="text-primary cursor-pointer"
                      onClick={() => cancelUpload()}
                  >
                      Cancel
                  </span>
              </div> */}
              </Row>
          )}
        </td>
      </tr>}
    </tbody>
    </Table>
    </div>
  )
}


const EnvInfo = ({store}) => {
  const env = store.selectedEnvironment
  const [showEdit, setShowEdit] = useState(false)
  return env !== null ? (
    <Card>
      <CardBody>
      <Col className='p-0 mt-xl-0'>
        <Info env={env} store={store} />
      </Col>
      </CardBody>
      <div className='d-flex justify-content-center align-items-center pt-0 pb-2'>
        <Button className='me-75' color='primary' onClick={() => setShowEdit(true)} disabled={isViewOnly()}>
          Edit
        </Button>
      </div>
      <AddEditEnv show={showEdit} setShow={setShowEdit} env={env} />
    </Card>
  ) : null
}

export default EnvInfo
