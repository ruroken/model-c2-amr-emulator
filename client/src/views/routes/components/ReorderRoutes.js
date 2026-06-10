// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState} from "react"
import {useDispatch, useSelector} from 'react-redux'
import {
  Modal,
  ModalHeader,
  ModalBody,
  Row,
  Col,
  Button,
  Spinner
} from "reactstrap"
import { Bounce, toast } from "react-toastify"
import DataTable from "react-data-table-component"

import { MdArrowDropUp, MdArrowDropDown } from "react-icons/md"

import {updateRoutes} from "../../robot/store"

const ReorderRoutes = ({show, setShow}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.robots)
  const {maps} = useSelector(state => state.mapview)

  const [routes, setRoutes] = useState(store.selectedRobot.routes)

  const routeIndex = (index) => {
    return store.selectedRobot.routes.findIndex((route, routeIndex) => routeIndex === index)
  }

  const onMoveBtnClick = (index, direction) => {
    const localRoutes = routes.slice()
    const movedRoute = localRoutes.splice(index, 1)
    localRoutes.splice(index + direction, 0, ...movedRoute)
    setRoutes(localRoutes)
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
              disabled={routeIndex(index) === 0}
              onClick={() => onMoveBtnClick(routeIndex(index), -1)}>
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
              disabled={routeIndex(index) === routes.length - 1}
              onClick={() => onMoveBtnClick(routeIndex(index), 1)}>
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
      cell: row => (row.isLoop ? 'Yes' : 'No'),
      width: '90px'
    }
  ]

  const onDiscard = () => {
    setShow(false)
  }
  const onSubmit = async() => {
    dispatch(updateRoutes({
      routes,
      robotId: store.selectedRobot._id
    })).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Route order updated`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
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
              <h1 className='mb-1'>Change Routes Order</h1>
            </div>

            <Row className='gy-2 pt-75'>
              
              <Col xs={12}>
                <DataTable
                  noHeader
                  className='react-dataTable'
                  columns={columns}
                  data={routes}
                />
              </Col>

              <Col xs={12} className='text-center mt-2 pt-50'>
                <Button disabled={store.editCreateLoading} type='button' className='me-1' color='primary' onClick={onSubmit}>
                  {store.editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
                </Button>
                <Button type='reset' color='secondary' outline onClick={onDiscard}>
                  Discard
                </Button>
              </Col>
            </Row>
          </ModalBody>
        </Modal>
      </>
  )
}

export default ReorderRoutes
