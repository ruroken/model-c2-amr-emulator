// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {
  Button,
  Col,
  Modal,
  ModalBody,
  ModalHeader
} from "reactstrap"

const SaveChangesAlert = ({ show, setShow, onSave = () => {}, onCancel = () => {} }) => {

  const closePopup = () => {
    setShow(!show)
  }

  const cancelClickHandler = () => {
    onCancel()
    setShow(false)
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={closePopup}
      className="modal-dialog-centered modal-md"
    >
      <ModalHeader className='bg-transparent' toggle={closePopup} />
      <ModalBody className="px-sm-5 mx-50 pb-5">

        <h1 className="mb-1 text-center">Save changes?</h1>

          <p className="mb-0 text-center">There are some unsaved changes.</p>
          <p className="mb-1 text-center">Do you want to save it?</p>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button type='button' className='me-1' color='primary' onClick={onSave}>
            Save
          </Button>
          <Button type='button' color='secondary' outline onClick={cancelClickHandler}>
            Cancel
          </Button>
        </Col>
      </ModalBody>
    </Modal>
  )
}

export default SaveChangesAlert
