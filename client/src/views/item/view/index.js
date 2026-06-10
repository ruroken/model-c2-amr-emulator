// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect} from "react"
import {Link, useParams} from "react-router-dom"

// ** Redux and actions
import {useDispatch, useSelector} from "react-redux"
import {clearSelection, loadItem} from "../store"

// ** Components
import {Alert, Button, Card, CardTitle, CardBody, Col, Row, Table} from "reactstrap"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import AddEditItem from "../components/AddEditItem"
import TasksList from "../../task/list"
import { getShapeHint } from '../components'
import { formatWeight, getGripperPressure, isViewOnly } from "@utils"

// ** Styles
import '@styles/base/pages/app-invoice.scss'


const ItemView = () => {
  const store = useSelector(state => state.items)
  const [showEdit, setShowEdit] = useState(false)
  const dispatch = useDispatch()
  const {id} = useParams()
  const item = store.selectedItem
  const { userData: { settings } } = useSelector(state => state.auth)

  useEffect(() => {
    dispatch(loadItem(id))
    // return () => {
    //   dispatch(clearSelection())
    // }
  }, [])

  return store.selectedLoading ? <LoadingSpinner/> : !item ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Environment</h4>
      <div className='alert-body'>
        Item with id: {id} can not be loaded.
      </div>
    </Alert>
  ) : (
    <div>
      <CardTitle tag='h4'>Items &rarr; {item.name}</CardTitle>
      <Row>
        <Col xs="6">
          <Card>
            <CardBody>
              <Table responsive>
                <tbody>
                <tr>
                  <td>Name</td>
                  <td>{item.name}</td>
                </tr>
                <tr>
                  <td>Shape Hint</td>
                  <td>{getShapeHint(item).label}</td>
                </tr>
                <tr>
                  <td>Description</td>
                  <td>{item.description}</td>
                </tr>
                <tr>
                  <td>Company</td>
                  <td>
                    <Link to={`/company/${item.company._id}`}>
                      {item.company.name}
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td>Detection Label</td>
                  <td>{item.detectionLabel}</td>
                </tr>
                <tr>
                  <td>Estimated Weight</td>
                  <td>{formatWeight(item.weight, settings.measurement)}</td>
                </tr>
                <tr>
                  <td>Gripper Pressure</td>
                  <td>{getGripperPressure(item.pressure).label}</td>
                </tr>
                </tbody>
              </Table>
              <div className="d-flex justify-content-center pt-2 pb-2">
                <Button color="primary" onClick={() => setShowEdit(true)} disabled={isViewOnly()}>
                  Edit
                </Button>
              </div>
            </CardBody>
          </Card>
        </Col>
        <Col xs="12">
          <TasksList itemId={id} companyId={item.company?._id}/>
        </Col>
        <AddEditItem item={item} show={showEdit} setShow={setShowEdit}/>
      </Row>
    </div>
  )
}

export default ItemView
