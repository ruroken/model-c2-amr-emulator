// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {Button, Col, Modal, ModalBody, ModalHeader, Spinner} from "reactstrap"
import { Bounce, toast } from "react-toastify"
import {useSelector} from "react-redux"


const DeleteWaypoint = ({ show, setShow, removeWaypoint }) => {
  const store = useSelector(state => state.robots)

  const handleDelete = async () => {
    removeWaypoint()
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      className="modal-dialog-centered modal-lg"
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)} />
      <ModalBody className="px-sm-5 mx-50 pb-5">
        <div className="text-center mb-2">
          <h1 className="mb-1">Delete Waypoint ?</h1>
        </div>
        <Col xs={12} className="text-center">
          <Button disabled={store.editCreateLoading} onClick={handleDelete} color="primary" type="submit" className="me-1">
            {store.editCreateLoading ? <Spinner size="sm"/> : 'Yes'}
          </Button>
          <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>
            No
          </Button>
        </Col>
      </ModalBody>
    </Modal>
  )
}

export default DeleteWaypoint
