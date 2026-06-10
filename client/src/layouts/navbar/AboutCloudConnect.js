// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import packageJson from '../../../package.json'
import metadata from '../../metadata.json'
import { formatDateTime } from '@utils'

// ** Reactstrap Imports
import {
  Modal,
  Button,
  ModalBody,
  ModalHeader,
  ModalFooter,
  Col,
  Row,
  Container
} from 'reactstrap'

// ** Styles
import '@styles/react/libs/react-select/_react-select.scss'
import {useSelector} from "react-redux"

const AboutCloudConnect = ({show, setShow}) => {
  const { userData: { settings } } = useSelector(state => state.auth)

  return (
      <div>
        <Modal
          backdrop="static"
          keyboard={false}
          modalClassName="modal-dialog-backdrop"
          centered
          isOpen={show}
          toggle={() => setShow(!show)}
        >
          <ModalHeader toggle={() => setShow(!show)}> About <b>Quasi Cloud Connect</b></ModalHeader>

          <ModalBody className="mb-1">
            <Container className="mt-1 mb-3 w-75">
              <img src="/logo.svg"></img>
            </Container>
            <h4>INTELLIGENT ROBOTS TO BETTER THE WORLD<sup>&reg;</sup></h4>
          </ModalBody>

          <ModalBody className="py-1 px-3">
            <Row className="d-flex mx-0 p-0 justify-content-between align-items-stretch mb-1 flex-xxxl-column border-bottom-primary">
              <Col xs={6} className="pl-0"><h5>Version:</h5></Col>
              <Col xs={6} className="pr-0"><h5 className="about-text-right">{packageJson.version}</h5></Col>
            </Row>
            <Row className="d-flex mx-0 p-0 justify-content-between align-items-stretch mb-1 flex-xxxl-column border-bottom-primary">
              <Col xs={6} className="pl-0"><h5>Build:</h5></Col>
              <Col xs={6} className="pr-0"><h5 className="about-text-right">{metadata.buildRevision}</h5></Col>
            </Row>
            <Row className="d-flex mx-0 p-0 justify-content-between align-items-stretch mb-1 flex-xxxl-column border-bottom-primary">
              <Col xs={6} className="pl-0"><h5>Date:</h5></Col>
              <Col xs={6} className="pr-0"><h5 className="about-text-right">{formatDateTime(metadata.buildDate, settings?.dateFormat, settings?.timeFormat)}</h5></Col>
            </Row>
            <Row className="d-flex mx-0 p-0 justify-content-between  mb-1 flex-xxxl-column ">
              <Col xs={12} className="pl-0"><h5>Made in USA</h5></Col>
            </Row>
            </ModalBody>

          <ModalFooter className="py-1 px-3">
            <Row className="d-flex mx-0 p-0 justify-content-between align-items-stretch mb-1 flex-xxxl-column w-100">
              <Col xs={3} className="pl-0"><a target="_blank" href="https://quasi.ai">www.quasi.ai</a></Col>
              <Col xs={9} className="pr-0"><h6 className="about-text-right">Copyright &copy; 2017-2025 Quasi, Inc.</h6>
              </Col>
            </Row>
            <Row>
            <Button color="primary" onClick={() => setShow(!show)}>Close</Button>
            </Row>
          </ModalFooter>
        </Modal>
    </div>
  )
}

export default AboutCloudConnect
