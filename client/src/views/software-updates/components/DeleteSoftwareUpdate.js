// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import {Button, Col, Modal, ModalBody, ModalHeader, Spinner} from "reactstrap"
import { deleteSoftwareUpdate } from '../store'
import {useDispatch} from "react-redux"
import { Bounce, toast } from "react-toastify"


const DeleteSoftwareUpdate = ({ softwareUpdate, show, setShow }) => {
  const [loading, setLoading] = useState(false)
  const dispatch = useDispatch()

  const handleDelete = async () => {
    setLoading(true)
    dispatch(deleteSoftwareUpdate({id: softwareUpdate._id})).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Software Update '${softwareUpdate.version}' successfully deleted`,
          {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    })
      setLoading(false)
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
      <ModalHeader className='bg-transparent' toggle={() => {
        setShow(false)
        setLoading(false)
      }} />
      <ModalBody className="px-sm-5 mx-50 pb-5">
        <div className="text-center mb-2">
          <h1 className="mb-1">Delete Software Update ?</h1>
        </div>
        <Col xs={12} className="text-center">
          <Button onClick={handleDelete} disabled={loading} color="primary" type="submit" className="me-1">
            {loading ? <Spinner size="sm"/> : 'Yes'}
          </Button>
          <Button type="reset" color="secondary" outline onClick={() => {
            setShow(false)
            setLoading(false)
          }}>
            No
          </Button>
        </Col>
      </ModalBody>
    </Modal>
  )
}

export default DeleteSoftwareUpdate
