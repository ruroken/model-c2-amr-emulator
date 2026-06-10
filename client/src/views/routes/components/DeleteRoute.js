// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import {Button, Col, Modal, ModalBody, ModalHeader, Spinner} from "reactstrap"
import { Bounce, toast } from "react-toastify"

import {useDispatch, useSelector} from "react-redux"
import {deleteRoute} from "../../robot/store"


const DeleteRoute = ({ show, setShow, routeId }) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.robots)
  const routeIndex = store.selectedRobot.routes.findIndex(route => route._id === routeId)
  const handleDelete = async () => {
    dispatch(deleteRoute({
      robotId: store.selectedRobot._id,
      routeId: routeIndex
    })).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success('Route deleted',
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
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
          <h1 className="mb-1">Delete Route ?</h1>
        </div>
        <Col xs={12} className="text-center">
          <Button onClick={handleDelete} disabled={store.editCreateLoading} color="primary" type="submit" className="me-1">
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

export default DeleteRoute
