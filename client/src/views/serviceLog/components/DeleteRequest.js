// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import {Button, Col, Modal, ModalBody, ModalHeader, Spinner} from "reactstrap"
import { Bounce, toast } from "react-toastify"

import {useDispatch, useSelector} from "react-redux"
import {updateRoutes} from "../../robot/store"
import ServiceRequest from "../../../services/ServiceRequest"


const DeleteRoute = ({ show, setShow, requestId, setRequests }) => {
  const dispatch = useDispatch()

  const currentPage = 1
  const rowsPerPage = 20
  const sort = {createdAt: -1}
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    setLoading(true)

    try {
      await new ServiceRequest(requestId).deleteRequest()

      ServiceRequest.getServiceRequests({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter: {}
      }).then((response) => {
        setShow(false)
        setRequests(response.data)
      toast.success('Request successfully deleted',
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      })
    } catch (err) {

      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    } finally {
      setLoading(false)
    }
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
          <h1 className="mb-1">Delete Request ?</h1>
        </div>
        <Col xs={12} className="text-center">
          <Button onClick={handleDelete} disabled={loading} color="primary" type="submit" className="me-1">
            {loading ? <Spinner size="sm"/> : 'Yes'}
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
