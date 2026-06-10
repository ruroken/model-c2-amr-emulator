// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import { Button, Col, Modal, ModalBody, ModalHeader, Spinner } from "reactstrap"
import { Bounce, toast } from "react-toastify"
import User from "../../../services/User"

const DeleteUser = ({ show, setShow, user, listRequest, clearSelectedUser }) => {
  const [loading, setLoading] = useState(false)

  if (!user) return null

  const handleAction = async () => {
    setLoading(true)
    const srv = new User(user._id)
    try {
      if (!user.disabled) {
        await srv.deleteUser()
        toast(
          <div>
            User successfully disabled.
            <Button
              color="link"
              size="sm"
              onClick={async () => {
                setLoading(true)
                try {
                  await srv.activateUser()
                  if (typeof listRequest === 'function') listRequest()
                  toast.success('User reactivated!', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
                } catch (err) {
                  toast.error('Failed to reactivate user', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
              style={{ padding: 0, marginLeft: 8 }}
            >
              Undo
            </Button>
          </div>,
          { transition: Bounce, hideProgressBar: true, autoClose: 5000, position: "top-center" }
        )
      } else {
        await srv.activateUser()
        toast.success('User successfully activated', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      }
      setShow(false)
      if (typeof clearSelectedUser === 'function') clearSelectedUser()
      if (typeof listRequest === 'function') listRequest()
    } catch (err) {
      toast.error(err?.message || err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    } finally {
      setLoading(false)
    }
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
        <div className="text-center mb-2">
          <h1 className="mb-1">
            {!user.disabled ? 'Disable selected user?' : 'Activate selected user?'}
          </h1>
        </div>
        <Col xs={12} className="text-center">
          <Button onClick={handleAction} disabled={loading} color="primary" type="submit" className="me-1">
            {loading ? <Spinner size="sm" /> : !user.disabled ? 'Disable' : 'Activate'}
          </Button>
          <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>
            No
          </Button>
        </Col>
      </ModalBody>
    </Modal>
  )
}

export default DeleteUser
