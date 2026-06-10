// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'

import {Card, Alert, CardBody, Button, Col, Row, Table, CardTitle} from "reactstrap"
import {useDispatch, useSelector} from "react-redux"
import {loadUser} from "../store"
import LoadingSpinner from "@components/spinner/Loading-spinner"
import AddEditUser from "../components/AddEditUser"
import EditPassword from "../components/EditPassword"
import {RenderRole} from "../components"
import TasksList from "../../task/list"
import ChangeLogList from "../../changelog/list"
import { formatDateTime, isViewOnly } from '@utils'

const UserView = () => {
  const { id } = useParams()

  const [showModal, setShowModal] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const store = useSelector(state => state.users)
  const currentUser = useSelector(state => state.auth?.userData)
  const { settings } = currentUser
  const dispatch = useDispatch()
  const user = store.selectedUser

  useEffect(() => {
    dispatch(loadUser(id))
  }, [dispatch, id])

  return (
    store.selectedLoading ? <div><LoadingSpinner /></div> : !user ? (
      <Alert color="danger">
        <h4 className='alert-heading'>Can not load User</h4>
        <div className='alert-body'>
          User with id: {id} can not be loaded.
        </div>
      </Alert>
    ) : (
      <div>
        <CardTitle tag='h4'>Users &rarr; {user.fullname} {user.disabled && '(Deleted)'}</CardTitle>
        <Row>
          <Col xs='6'>
          <Card>
            <CardBody>
            <Col className='p-0 mt-xl-0'>
            <Table responsive>
              <tbody>
                <tr>
                  <td>Username:</td>
                  <td>{user.username}</td>
                </tr>
                <tr>
                  <td>Full Name:</td>
                  <td>{user.fullname}</td>
                </tr>
                <tr>
                  <td>Email:</td>
                  <td>{user.email}</td>
                </tr>
                <tr>
                  <td>Role:</td>
                  <td> <RenderRole role={user.role} /> {isViewOnly(user) ? '(View Only)' : ''}</td>
                </tr>
                <tr>
                  <td>Company:</td>
                  <td>
                    <Link to={`/company/${user.company?._id}`}>{user.company?.name}</Link>
                  </td>
                </tr>
              <tr>
                <td>Last Login: </td>
                <td>{formatDateTime(user.lastLogin, settings?.dateFormat, settings?.timeFormat)}</td>
              </tr>
              </tbody>
            </Table>
            <div className="d-flex justify-content-center pt-0 mt-1">
              <Button className='me-75' onClick={() => setShowModal(true)} color="primary" disabled={isViewOnly()}>Edit</Button>
              {currentUser.role === 'admin' || currentUser._id === user._id ? (
                  <Button onClick={() => setShowPassword(true)} color="primary" disabled={isViewOnly()}>Change Password</Button>
              ) : null}
            </div>
            </Col>
            </CardBody>
            </Card>
          </Col>
        </Row>
        <ChangeLogList userId={user._id}/>
        <AddEditUser user={user} setShow={setShowModal} show={showModal}/>
        <EditPassword show={showPassword} setShow={setShowPassword} user={user}/>
      </div>
    )
  )
}

export default UserView
