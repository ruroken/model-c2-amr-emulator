// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from 'react'
import {Card, CardBody, CardImg, CardText, Row, Col, Button, Input, Label, Progress} from 'reactstrap'
import { Download, Upload } from 'react-feather'

import AddEditCompany from '../components/AddEditCompany'

import { downloadDetectionModel, uploadDetectionModel } from '../store'
import { useDispatch } from 'react-redux'
import {amIAdmin, isViewOnly} from '@utils'
import Company from '../../../services/Company'
import CostEstimates from "../components/CostEstimates"

const DetectionModel = ({company}) => {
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
    companyId: company._id,
    onStart,
    onProgress,
    onFinish
  }
  const downloadModel = () => {
    dispatch(downloadDetectionModel(dispatchParams))
  }

  const uploadModel = (e) => {
    const file =  e.target.files[0]

    dispatch(uploadDetectionModel({...dispatchParams, file}))
  }
  return (
    <div>
      <span className='me-2'>Model File Version: {company?.detectionModelVersion || 0}</span>
      <Button tag={Label} className='mb-50 me-75' size='sm' color='primary' disabled={disableButtons || isViewOnly()}>
        <Upload size={10}/>
        <Input type='file'  hidden onChange={uploadModel} />
      </Button>
      <Button className='mb-50' color='primary' size='sm' onClick={downloadModel} disabled={!company.detectionModelFile || disableButtons || isViewOnly()} >
        <Download size={10} />
      </Button>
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
    </div>
  )
}

const ContactInfo = ({company}) => {
  return (
    <Col className='p-0 mt-xl-0'>
    <h6 className='mb-1'>Contact:</h6>
    <table>
      <tbody>
        <tr>
          <td className='pe-1'>Name:</td>
          <td>
            <span className='fw-bold'>{company.contact_name}</span>
          </td>
        </tr>
        <tr>
          <td className='pe-1'>Email:</td>
          <td>{company.email}</td>
        </tr>
        <tr>
          <td className='pe-1'>Phone:</td>
          <td>{company.phone}</td>
        </tr>
      </tbody>
    </table>
  </Col>
  )
}

const escapedNewLineToLineBreakTag = (string) => {
  return (string || '').split('\n').map((item, index) => {
    return (index === 0) ? item : [<br key={index} />, item]
  })
}
const CompanyInfo = ({store}) => {
  const company = store.selectedCompany
  const [showEdit, setShowEdit] = useState(false)
  const [showEstimates, setShowEstimates] = useState(false)

  const urlData = (logo) => {
    const data = Buffer.from(logo?.data || [], "binary").toString("base64")
    return `data:${logo?.type};base64,${data}`
  }

  const [logoData, setLogoData] = useState(urlData(company?.logo))

  const onChangeLogo = (e) => {
    const reader = new FileReader(),
    files = e.target.files
    reader.onload = async function () {
      const logo = {data: reader.result, type: files[0].type}
      setLogoData(urlData(logo))
      const api = new Company(company._id)
      await api.saveLogo(files[0])
      //setAvatar(reader.result)
    }
    reader.readAsArrayBuffer(files[0])
  }

  return company !== null ? (
    <Card style={{ height: `calc(100% - 2rem)` }}>
      <CardBody>
        <div className="d-flex align-items-center">
          <img src={logoData} height='80' width='80'/>
          <span className='h2 ms-1 mt-1'>{company.name}</span>
        </div>

        {amIAdmin() && (
            <div className='ms-40'>
              <Button tag={Label} className='' size='sm' color='secondary' outline disabled={isViewOnly()}>
                Upload
                <Input type='file' onChange={onChangeLogo} hidden accept='image/*'/>
              </Button>

              <br></br>

              {company.hasRobots && 'Robots '}
              {company.hasCarts && 'Carts'}
            </div>
        )}
        {/* <CardText className='fw-bolder'>{company.name}</CardText> */}

      </CardBody>

      {amIAdmin() && (
          <>
            <hr/>

            <CardBody>
              <h6 className='mb-1'>Address:</h6>
              <CardText>{escapedNewLineToLineBreakTag(company.address)}</CardText>
            </CardBody>

            <hr/>

            <CardBody>
              <ContactInfo company={company}/>
            </CardBody>

            <hr/>

            <CardBody>
              <Col className='p-0 mt-xl-0' xl='4'>
                <h6 className='mb-1'>Comments:</h6>
                <p>{escapedNewLineToLineBreakTag(company.comments)}</p>
              </Col>
            </CardBody>

            <hr/>

            <CardBody>
              <DetectionModel company={company}/>
            </CardBody>

            <hr/>

            <div className='d-flex justify-content-center align-items-center pt-0 pb-2'>
              <Button className='me-75' color='primary' onClick={() => setShowEdit(true)} disabled={isViewOnly()}>
                Edit
              </Button>

              <Button className='me-75' color="primary" onClick={() => setShowEstimates(true)} disabled={isViewOnly()}>
                $
              </Button>
            </div>

            <AddEditCompany show={showEdit} setShow={setShowEdit} store={store}/>
            <CostEstimates show={showEstimates} setShow={setShowEstimates} company={company}/>
          </>
      )}

    </Card>
  ) : null
}

export default CompanyInfo
