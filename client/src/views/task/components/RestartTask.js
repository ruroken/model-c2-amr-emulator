// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useState} from 'react'

import {Button, Col, Modal, ModalBody, ModalHeader, Spinner} from "reactstrap"
import {useDispatch, useSelector} from "react-redux"
import {Bounce, toast} from "react-toastify"
import {updateTask} from "../store"


const RestartTask = ({ show, setShow, task }) => {
  const dispatch = useDispatch()
  const [disableSubmit, setDisableSubmit] = useState(false)

  const handleCancel = () => {
    setDisableSubmit(true)
    dispatch(updateTask({ taskId: task._id, status: (task.robot ? 'assigned' : 'pending')})).unwrap()
      .then(() => {
        setDisableSubmit(false)
        setShow(false)
        toast.success(`Task successfully restarted`,
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      })
      .catch(err => {
        setDisableSubmit(false)
        toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      })
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className="modal-dialog-centered modal-lg"
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)} />
      <ModalBody className="px-sm-5 mx-50 pb-5">
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{`Restart task '${task?.name}'`}</h1>
        </div>
        <Col xs={12} className="text-center">
          <Button onClick={handleCancel} color="primary" disabled={disableSubmit} type="submit" className="me-1">
            {disableSubmit ? <Spinner size="sm"/> : 'Restart'}
          </Button>
          <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>Discard</Button>
        </Col>
      </ModalBody>
    </Modal>
  )
}

export default RestartTask
