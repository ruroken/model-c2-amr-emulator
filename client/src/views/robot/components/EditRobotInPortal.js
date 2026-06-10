// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useEffect} from "react"
import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, Spinner, FormFeedback} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'

import {robotsList, updateRobotPortal} from '../store'
import {useDispatch, useSelector} from 'react-redux'

import { toast, Bounce } from 'react-toastify'

import '@styles/react/libs/flatpickr/flatpickr.scss'
import '@styles/react/libs/react-select/_react-select.scss'
import DOMPurify from "dompurify"

const EditRobotInPortal = ({show, setShow, store, robotData}) => {
  const robot = robotData || null
  const storeRobots = useSelector(state => state.robots.data)
  const dispatch = useDispatch()

  const defaultValues = {
    name: robot?.name || ''
  }

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setError,
    formState: { errors, isValid }
  } = useForm({defaultValues, mode: 'onChange'})

  useEffect(() => {
    dispatch(
      robotsList({
        envId: robotData.environment._id,
        companyId: robotData.company._id
      })
    )
  }, [dispatch])

  const onSubmit = async(data) => {
    if (!isValid) return

    if (storeRobots.findIndex(robot => robot.name === data.name) >= 0) {
      setError("name", { type: "custom", message: "custom message" })
      return
    }

    const params = {
      name: DOMPurify.sanitize(data.name)
    }

    dispatch(updateRobotPortal({
      ...params,
      robotId: robot._id
    })).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Robot ${data.serialNumber} updated`,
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
      isOpen={show} toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-md'
      onClosed={() => reset(defaultValues)}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>Edit Robot Name</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col md={12} xs={12}>
          <Label className="form-label" for="name">Name</Label>
          <Controller
            name="name"
            control={control}
            rules={{required: true}}
            render={({ field }) => (
              <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
            )}
          />
          {errors.name && <FormFeedback>Robot Name must be unique</FormFeedback>}
        </Col>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button disabled={store.editCreateLoading || getValues('name') === robotData.name} type='submit' className='me-1' color='primary'>
            {store.editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
          </Button>
          <Button type='reset' color='secondary' outline onClick={() => setShow(false)}>
            Discard
          </Button>
        </Col>
      </Row>
    </ModalBody>
    </Modal>

  )
}

export default EditRobotInPortal
