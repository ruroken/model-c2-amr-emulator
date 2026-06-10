// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { Button, Col, Modal, ModalBody, ModalHeader } from "reactstrap"


const ConfirmDlg = ({ show, setShow, msg, handleConfirm }) => {
  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className="modal-dialog-centered modal-lg"
    >
      <ModalHeader className='bg-transparent' />
      <ModalBody className="px-sm-5 mx-50 pb-5">
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{msg}</h1>
        </div>
        <Col xs={12} className="text-center">
          <Button onClick={() => { setShow(false); if (handleConfirm) handleConfirm() }} color="primary" type="submit" className="me-1">
            Yes
          </Button>
          <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>No</Button>
        </Col>
      </ModalBody>
    </Modal>
  )
}

export default ConfirmDlg
