// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {Button, Card, CardBody, CardHeader, CardTitle} from "reactstrap"
import DataTable from 'react-data-table-component'
import {useEffect, useState} from "react"
import { useSelector, useDispatch } from 'react-redux'
import {loadRoutes} from "../../robot/store"
import {IoCreateOutline, IoTrashOutline} from "react-icons/io5"
import DeleteRoute from "../components/DeleteRoute"
import AddEditRoute from "../components/AddEditRoute"
import ReorderRoutes from "../components/ReorderRoutes"

import { amIAdmin, isViewOnly } from '@utils'

const CartRoutesList = ({robotId}) => {
    const dispatch = useDispatch()
    const selectedRobot = useSelector(state => state.robots.selectedRobot)
  const {maps} = useSelector(state => state.mapview)

    const [selectedItem, setSelectedItem] = useState(null)
    const [showAddEditModal, setShowAddEditModal] = useState(false)
    const [showReorderModal, setShowReorderModal] = useState(false)
    const [showDeleteModal, setShowDeleteModal] = useState(false)

    const emptyRouteTemplate = {_localId: `route${selectedRobot.routes.length}`, waypoints: []}

    useEffect(() => {
            dispatch(loadRoutes(robotId))
    }, [dispatch])

  const getFilteredRoutesByMap = () => {
      return selectedRobot.routes
      // return selectedRobot.routes.filter(route => maps.find(map => map._id === route.map))
  }

    const handleShowModal = (row, setShowState) => {
        setSelectedItem(row)
        setShowState(true)
    }

    const columns = [
      {
        name: 'Name',
        width: '270px',
        cell: row => row.name
      },
      {
        name: 'Map Area',
        cell: row => maps.find(map => map._id === row.map)?.name || ''
      },
      {
        name: 'Number of Waypoints',
        cell: row => row.waypoints.length
      },
      {
        name: 'Loop',
        cell: row => (row.isLoop ? 'Yes' : 'No')
      },
      {
        name: 'Actions',
        width: '150px',
        cell: row => (
          <div className={`column-action ${isViewOnly() ? 'column-action--disabled' : ''}`}>
            <IoCreateOutline
              className='me-50 cursor-pointer'
              title="Edit"
              size={23}
              onClick={() => handleShowModal(row, setShowAddEditModal)}
            />
            <IoTrashOutline
              className='me-50 cursor-pointer'
              title="Delete"
              size={20}
              onClick={() => handleShowModal(row, setShowDeleteModal)}
            />
          </div>
        )
      }
    ]

  return (
    <div>
      <Card>
        <CardHeader className="border-bottom">
          <CardTitle tag="h4">Routes</CardTitle>
          <div className="d-flex gap-1">
            {getFilteredRoutesByMap().length > 1 && (
              <Button color='primary' onClick={() => handleShowModal(null, setShowReorderModal)}>
                Change Order
              </Button>
            )}

            <Button color='primary' onClick={() => handleShowModal(emptyRouteTemplate, setShowAddEditModal)}
                    disabled={isViewOnly()}>
              Add Route
            </Button>
          </div>
        </CardHeader>
        <CardBody className="react-dataTable p-0">
        <DataTable
          noHeader
          className='react-dataTable'
          columns={columns}
          data={getFilteredRoutesByMap()}
        />
        </CardBody>
      </Card>

      {showDeleteModal && (
        <DeleteRoute
          setShow={setShowDeleteModal}
          show={showDeleteModal}
          routeId={selectedItem._id}
        />
      )}

      {showAddEditModal && (
        <AddEditRoute
          show={showAddEditModal}
          setShow={setShowAddEditModal}
          routeData={selectedItem}
        />
      )}

      {showReorderModal && (
        <ReorderRoutes
          show={showReorderModal}
          setShow={setShowReorderModal}
        />
      )}
    </div>
  )
}

export default CartRoutesList
