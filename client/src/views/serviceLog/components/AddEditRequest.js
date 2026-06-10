// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Modal, ModalHeader, ModalBody, Row, Label, Input, FormFeedback, Col, Button, Spinner} from "reactstrap"
import {Controller, useForm, useWatch} from 'react-hook-form'
import {useEffect, useMemo, useState} from "react"
import {useDispatch, useSelector} from 'react-redux'

import '@styles/react/libs/flatpickr/flatpickr.scss'
import '@styles/react/libs/react-select/_react-select.scss'
import {CategorySelect, categoryOptions, robotSerialNumbersOptions, SerialNumberSelect} from "./index"
import {robotsList} from "../../robot/store"
import Flatpickr from "react-flatpickr"
import ServiceRequest from "../../../services/ServiceRequest"
import {Bounce, toast} from "react-toastify"
import DOMPurify from "dompurify"

const AddEditRequest = ({show, setShow, requestData, setRequests}) => {
  const request = requestData || null
  const dispatch = useDispatch()
  const storeRobots = useSelector(state => state.robots.data)
  const [loading, setLoading] = useState(false)

  const currentPage = 1
  const rowsPerPage = 20
  const sort = {createdAt: -1}
  const serialNumbersOptions = robotSerialNumbersOptions(storeRobots)
  const serviceCategoryOptions = categoryOptions()

  useEffect(() => {
    dispatch(
        robotsList({
          sort: {createdAt: -1}
        })
    )
  }, [])

  const defaultValues = {
    robot: request?.robot ? {value: request.robot._id, label: request.robot.serialNumber} : '',
    description: request?.description || '',
    category: request?.category ? serviceCategoryOptions.find(option => option.label === request.category) : serviceCategoryOptions[0],
    cost: request?.cost || 0,
    code: request?.code || '',
    date: request?.date || ''
  }

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    watch,
    formState: { errors, isValid }
  } = useForm({defaultValues, mode: 'onChange'})

  const onSubmit = async(data) => {
    // console.log('data', data, isValid, errors)
    if (!isValid) return

    const params = {
      robot: data.robot.value,
      description: DOMPurify.sanitize(data.description),
      category: data.category.label,
      cost: DOMPurify.sanitize(Number(data.cost)),
      code: DOMPurify.sanitize(data.code),
      date: Array.isArray(data.date) ? data.date[0] : data.date
    }

    setLoading(true)

    try {
      request ? await new ServiceRequest(requestData._id).updateRequest(params) : await ServiceRequest.createRequest(params)

      ServiceRequest.getServiceRequests({
        page: currentPage,
        perPage: rowsPerPage,
        sort,
        filter: {}
      }).then((response) => {
        setShow(false)
        setRequests(response.data)

        toast.success(`Service Entry ${request ? 'updated' : 'created'}`,
            { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      })
    } catch (e) {
      console.log(e)
      setRequests(null)
      toast.error(e || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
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
      className='modal-dialog-centered modal-lg'
      onClosed={() => reset(defaultValues)}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{`${request ? 'Edit Service Entry' : 'Add Service Entry'}`}</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col md={6} xs={12}>
          <Label className="form-label" for="category">Service Category</Label>
          <Controller
              name="category"
              control={control}
              rules={{required: true}}

              render={({field}) => (
                  <CategorySelect
                      className={`react-select ${errors.category ? 'is-invalid' : ''}`}
                      classNamePrefix='select'
                      id='category'
                      isClearable={false}
                      onChange={field.onChange}
                      options={serviceCategoryOptions || []}
                      value={field.value}
                      invalid={!!errors.category && true}
                  />
              )}
          />
          {errors.category && <FormFeedback>{errors.category.message}</FormFeedback>}
        </Col>

        <Col md={6} xs={12}>
        <Label className="form-label" for="code"> Service Code</Label>
        <Controller
            name="code"
            control={control}
            rules={{required: true}}
            render={({ field }) => (
                <Input {...field} id='code' value={field.value} invalid={errors.code && true} />
            )}
        />
        {errors.code && <FormFeedback>{errors.code.message}</FormFeedback>}
      </Col>

        <Col md={6} xs={12}>
          <Label className="form-label" for="robot">Robot</Label>
          <Controller
              name="robot"
              control={control}
              rules={{required: true}}

              render={({field}) => (
                  <SerialNumberSelect
                      className={`react-select ${errors.robot ? 'is-invalid' : ''}`}
                      classNamePrefix='select'
                      id='robot'
                      isClearable={false}
                      onChange={field.onChange}
                      options={serialNumbersOptions || []}
                      value={field.value}
                      invalid={!!errors.robot && true}
                  />
              )}
          />
          {errors.robot && <FormFeedback>{errors.robot.message}</FormFeedback>}
        </Col>
        
        <Col md={6} xs={12} >
          <Label className='form-label' for='date'>Service Date</Label>
          <Controller
              control={control}
              name='date'
              rules={{required: true}}
              render={({ field }) => (
                  <Flatpickr
                      id='date'
                      name={field.name}
                      ref={field.ref}
                      className={`form-control ${errors.date ? 'is-invalid' : ''}`}
                      value={field.value}
                      options={{ dateFormat: 'Y-m-d' }}
                      invalid={errors.date && true}
                      onChange={date => field.onChange(date[0])}
                  />
              )}
          />
          {errors.date && <FormFeedback>Please enter a valid Service Date</FormFeedback>}
        </Col>

        <Col md={6} xs={12}>
          <Label className="form-label" for="cost">Service Cost</Label>
          <Controller
              name="cost"
              control={control}
              rules={{min: 0}}
              render={({field}) => (
                  <Input
                      {...field}
                      value={field.value}
                      type="number"
                      id="cost"
                      invalid={!!errors.cost && true}
                  />
              )}
          />
        </Col>

        <Col xs={12}>
          <Label className='form-label' for='description'>Service Description</Label>
          <Controller
              control={control}
              name='description'
              render={({ field }) => (
                  <Input {...field} type='textarea' id='description' rows='3' value={field.value}  />
              )}
          />
        </Col>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button type='submit' className='me-1' color='primary'>
           Submit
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

export default AddEditRequest
