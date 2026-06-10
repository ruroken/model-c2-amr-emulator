// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect} from "react"
import {useDispatch, useSelector} from 'react-redux'
import { useForm, Controller } from 'react-hook-form'
import {
  Modal,
  ModalHeader,
  ModalBody,
  Row,
  Col,
  Label,
  Button,
  Input,
  FormFeedback, Spinner
} from "reactstrap"
import { Bounce, toast } from "react-toastify"
import DataTable from "react-data-table-component"

import {IoCreateOutline, IoTrashOutline} from "react-icons/io5"
import { MdArrowDropUp, MdArrowDropDown } from "react-icons/md"

import AddEditWaypoint from "./AddEditWaypoint"
import DeleteWaypoint from "./DeleteWaypoint"
import {deleteWaypoint, updateRoutes, updateWaypoint} from "../../robot/store"
import {cartMapOptions, MapListSelect} from "./index"
import DOMPurify from "dompurify"

const AddEditRoute = ({show, setShow, routeData}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.robots)
  const mapviewStore = useSelector(state => state.mapview)

  const [selectedItem, setSelectedItem] = useState(null)
  const [route, setRoute] = useState(routeData)
  const [showAddEditModal, setShowAddEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isMapSelected, setIsMapSelected] = useState(false)

  const mapOptions = cartMapOptions(mapviewStore.maps)

  const getDefaultRouteMap = () => {
    if (!route?.map && !!route._id && mapviewStore.maps.length === 1) return mapviewStore.maps[0]._id

    if (!route?.map && route._id) return null

    if (route?.map) return route?.map

    return null
  }

  const defaultValues = {
    map: getDefaultRouteMap(),
    name: route?.name || '',
    isLoop: route?.isLoop || false
  }

  const {
    control,
    handleSubmit,
    reset,
    getValues,
      setError,
    watch,
    formState: { errors, isValid }
  } = useForm({defaultValues, mode: 'onChange'})

  useEffect(() => {
    if (defaultValues.map) {
      setIsMapSelected(true)
    }
  }, [defaultValues])

  const handleShowModal = (waypoint, setShowState) => {
    if (route._localId) {
      setRoute({...route, map: getValues('map')?.value || null})
    }

    setSelectedItem(waypoint)
    setShowState(true)
  }

  const waypointIndex = (index) => {
    return route.waypoints.findIndex((waypoint, waypointIndex) => waypointIndex === index)
  }

  const onMoveBtnClick = (index, direction) => {
    const waypoints = route.waypoints.slice()
    const movedWaypoint = waypoints.splice(index, 1)
    waypoints.splice(index + direction, 0, ...movedWaypoint)
    setRoute({...route, waypoints})
  }

  const columns = [
    {
      name: 'Order',
      cell: (row, index) => {
        return (
            <div className="column-order-btns position-relative" style={{left: -8}}>
              <Button
                  outline
                  size='sm'
                  color="primary"
                  className='cursor-pointer px-0 py-0'
                  disabled={waypointIndex(index) === 0}
                  onClick={() => onMoveBtnClick(waypointIndex(index), -1)}>
                <MdArrowDropUp
                    title="Move up"
                    size={15}
                />
              </Button>

              <Button
                  outline
                  size='sm'
                  color="primary"
                  className='cursor-pointer px-0 py-0'
                  disabled={waypointIndex(index) === route.waypoints.length - 1}
                  onClick={() => onMoveBtnClick(waypointIndex(index), 1)}>
                <MdArrowDropDown
                    title="Move down"
                    size={15}
                />
              </Button>
            </div>
        )
      },
      width: '25px'
    },
    {
      name: 'Waypoint Name',
      cell: row => row.waypointName,
      width: '180px'
    },
    {
      name: 'Wait Time',
      cell: row => (row.waitTime !== null ? row.waitTime : ''),
      width: '115px'
    },
    {
      name: 'UI Message',
      cell: row => row.messageText
    },
    {
      name: 'UI Button Text',
      cell: row => row.buttonText,
      width: '155px'
    },
    {
      name: 'Actions',
      width: '110px',
      cell: row => (
          <div className="column-action">
            <IoCreateOutline
                className='me-25 cursor-pointer'
                title="Edit"
                size={23}
                onClick={() => handleShowModal(row, setShowAddEditModal)}
            />
            <IoTrashOutline
                className='cursor-pointer'
                title="Delete"
                size={20}
                onClick={() => handleShowModal(row, setShowDeleteModal)}
            />
          </div>
      )
    }
  ]

  // if (!routeData.map) {
  //   columns.splice(1, 0, ({
  //     name: 'Map Area',
  //     width: '115px',
  //     cell: row => (mapviewStore.maps.length > 1 ? (row.map?.name ? row.map.name : mapviewStore.maps.find(map => map._id === row.map).name) : mapviewStore.maps[0].name)
  //   }))
  // }

  const shrinkWaypointArray = () => {
    const waypoints = route.waypoints.filter(waypoint => waypoint._id !== selectedItem._id || waypoint._localId !== selectedItem._localId)

    setRoute({ ...route, waypoints })

    const routeId = store.selectedRobot.routes.findIndex(r => r.name === route.name)
    const waypointId = route.waypoints.findIndex(w => w.waypointName === selectedItem.waypointName)

    if (routeId >= 0 && selectedItem._id) {
      dispatch(deleteWaypoint({
        robotId: store.selectedRobot._id,
        routeId,
        waypointId
      })).unwrap().then((/*res*/) => {
        setShowDeleteModal(false)
        toast.success('Waypoint deleted',
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      }).catch((err) => {
        console.error('onSubmit error: ', err)
        toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      })
    } else {
      setShowDeleteModal(false)
      toast.success('Waypoint deleted',
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }
  }

  const expandWaypointArray = (newWaypoint) => {
    if (route.waypoints.findIndex(w => w._localId === newWaypoint._localId) < 0) {
      setRoute({ ...route, waypoints: [...route.waypoints, newWaypoint] })
      setShowAddEditModal(false)
      toast.success('Waypoint created',
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      return
    }

    // Else it's editing existing waypoint, we find index of existing waypoint (local or from server)
    // and set it to it's old place
    const waypointIndexInArray = route.waypoints.findIndex(w => (w._id ? w._id === newWaypoint._id : w._localId === newWaypoint._localId))

    if (route._localId) {
      setRoute({ ...route, waypoints: [].concat(route.waypoints.slice(0, waypointIndexInArray), newWaypoint, route.waypoints.slice(waypointIndexInArray + 1)) })
      setShowAddEditModal(false)
      toast.success('Waypoint updated',
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      return
    }

    if (route._id) {
      const routeId = store.selectedRobot.routes.findIndex(r => r.name === route.name)
      const waypointId = route.waypoints.findIndex(w => w.waypointName === selectedItem.waypointName)

      dispatch(updateWaypoint({
        robotId: store.selectedRobot._id,
        routeId,
        waypointId,
        waypoint: newWaypoint
      })).unwrap().then((/*res*/) => {
        setRoute({ ...route, waypoints: [].concat(route.waypoints.slice(0, waypointIndexInArray), newWaypoint, route.waypoints.slice(waypointIndexInArray + 1)) })
        setShowAddEditModal(false)
        toast.success('Waypoint updated',
            { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      }).catch((err) => {
        console.error('onSubmit error: ', err)
        toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      })
    }
  }

  const getNewRoutes = (newRoute) => {
    const routesArray = store.selectedRobot.routes.slice()

    routesArray.map((route) => {
      delete route._localId
      return {...route, waypoints: route.waypoints.map((waypoint) => (delete waypoint._localId))}
    })

    delete newRoute._localId

    newRoute.waypoints.map((waypoint) => (delete waypoint._localId))
    
    // If it's no _id from server in route - it's creating case. 
    // So push this new route to routes array 
    if (!route._id) {
      return [].concat(routesArray, newRoute)
    }
    
    // Else it's editing existing route, so it has _id
    const prevRouteIndex = routesArray.findIndex(r => r._id === route._id)
    return [].concat(routesArray.slice(0, prevRouteIndex), newRoute, routesArray.slice(prevRouteIndex + 1))
  }

  const onSubmit = async(data) => {
    // console.log('data', data, isValid, errors)
    
    // If it's already exists route with same name in array - setError
    if (store.selectedRobot.routes.filter(r => r.name === data.name &&  r._id !== route?._id).length > 0) {
      setError('name', { type: 'custom', message: 'Route name must be unique' })
      return
    }

    if (!isValid) return

    const newRoute = {
    ...(route?._id && {_id: route._id}),
      name: DOMPurify.sanitize(data.name),
      isLoop: data.isLoop,
      waypoints: route.waypoints || []
    }

    if (data.map) {
      newRoute.map = data.map.value ? data.map.value : data.map
    }

    dispatch(updateRoutes({
      routes: getNewRoutes(newRoute),
        robotId: store.selectedRobot._id
      })).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Route ${data.name} ${route ? 'updated' : 'created'}`,
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
  }

  const onDiscard = () => {
    setRoute({ ...route, waypoints: [] })
    setShow(false)
  }

  const onAreaMapChange = ({e, field}) => {
    field.onChange(e)
    setIsMapSelected(true)
  }

  return (
      <>
        <Modal
          backdrop="static"
          keyboard={false}
          isOpen={show}
          toggle={() => setShow(!show)}
          className='modal-dialog-centered route-modal-max-width'
          onClosed={() => reset(defaultValues)}
        >
          <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
          <ModalBody className='px-sm-5 mx-50 pb-5'>
            <div className='text-center mb-2'>
              <h1 className='mb-1'>{`${route._id ? 'Edit Route' : 'Add Route'}`}</h1>
            </div>
            <Row tag='form' className='gy-2 pt-75' onSubmit={handleSubmit(onSubmit)}>
              <Col md={5} xs={12}>
                <Label className="form-label" for="name">Route Name</Label>
                <Controller
                    name="name"
                    control={control}
                    rules={{required: true}}
                    render={({ field }) => (
                        <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
                    )}
                />
                {errors.name && <FormFeedback>{errors.name.message}</FormFeedback>}
              </Col>

              <Col md={5} xs={12}>
                <Label className="form-label" for="map">Area Map</Label>
                <Controller
                  name="map"
                  control={control}
                  rules={{required: true}}
                  render={({ field }) => (
                    <MapListSelect
                      className={`react-select ${errors.map ? 'is-invalid' : ''}`}
                      classNamePrefix='select'
                      id='map'
                      isClearable={false}
                      onChange={(e) => onAreaMapChange({e, field})}
                      options={mapOptions || []}
                      value={mapOptions.find(option => option.value === field.value)}
                      invalid={!!errors.map && true}
                      isDisabled={route?.map || route.waypoints.length > 0}
                    />
                  )}
                />
                {errors.map && <FormFeedback>Please select an Area Map</FormFeedback>}
              </Col>

              <Col md={2} xs={12} className='d-flex align-items-md-end justify-content-end routes-modal-loop-checkbox'>
                <Controller
                    control={control}
                    name='isLoop'
                    render={({field}) => (
                          <div className='form-check'>
                            <Input type='checkbox' id='isLoop' {...field} checked={field.value}/>
                            <Label className='form-check-label' for='isLoop'>
                              Loop Route
                            </Label>
                          </div>
                    )}
                />
              </Col>
              
              <Col xs={12}>
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <span>Route Waypoints</span>
                  <Button
                      color='primary'
                      size="sm"
                      onClick={() => handleShowModal({}, setShowAddEditModal)}
                      disabled={!isMapSelected}
                  >
                    Add Waypoint
                  </Button>
                </div>
                
                {route.waypoints.length > 0 && (
                    <DataTable
                        noHeader
                        className='react-dataTable routes-waypoint-list'
                        columns={columns}
                        data={route.waypoints}
                    />
                )}
              </Col>

              <Col xs={12} className='text-center mt-2 pt-50'>
                <Button disabled={store.editCreateLoading} type='submit' className='me-1' color='primary'>
                  {store.editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
                </Button>
                <Button type='reset' color='secondary' outline onClick={onDiscard}>
                  Discard
                </Button>
              </Col>
            </Row>
          </ModalBody>
        </Modal>

        {showAddEditModal && (
            <AddEditWaypoint
                show={showAddEditModal}
                setShow={setShowAddEditModal}
                waypointData={selectedItem}
                route={route}
                addWaypoint={expandWaypointArray}
            />
        )}

        {showDeleteModal && (
            <DeleteWaypoint
                show={showDeleteModal}
                setShow={setShowDeleteModal}
                removeWaypoint={shrinkWaypointArray}
            />
        )}
      </>
  )
}

export default AddEditRoute
