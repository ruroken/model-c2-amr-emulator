// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'

import { updateRobotModel, createRobotModel } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import { toast, Bounce } from 'react-toastify'

import '@styles/react/libs/react-select/_react-select.scss'
import Flatpickr from "react-flatpickr"
import { getType, TypeSelect } from '.'
import DOMPurify from "dompurify"

const AddEditRobotModel = ({show, setShow, robotModel}) => {
  const model = robotModel || null
  
  const defaultValues = {
    name: model?.name || '',
    description: model?.description || '',
    modelStartDate: model?.modelStartDate || '',
    modelEndDate: model?.modelEndDate || '',
    version: model?.version || '',
    type: model?.type || '',
    comments: model?.comments || ''
  }
  
  const {
    control,
    reset,
    setError,
    setValue,
    handleSubmit,
    formState: { errors }
  } = useForm({defaultValues})

  const dispatch = useDispatch()
  const store = useSelector(state => state.robotmodels)

  const onSubmit = async(data) => {
    const params = {
      name: DOMPurify.sanitize(data.name),
      description: DOMPurify.sanitize(data.description),
      modelStartDate: data.modelStartDate,
      modelEndDate: data.modelEndDate,
      version: DOMPurify.sanitize(data.version),
      type: data.type.value,
      comments: DOMPurify.sanitize(data.comments)
    }

    const action = robotModel ? updateRobotModel({
      ...params,
      modelId: model._id
    }) : createRobotModel(params)
    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Robot Model '${data.name}' ${robotModel ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 4000, position: "top-center" })
    })
  }
  const handleSelectedEvent = () => {
    setValue('name', robotModel?.name || '')
    setValue('description', robotModel?.description || '')
    setValue('modelStartDate', robotModel?.modelStartDate || '')
    setValue('modelEndDate', robotModel?.modelEndDate || '')
    setValue('version', robotModel?.version || '')
    setValue('type', robotModel?.type || '')
    setValue('comments', robotModel?.comments || '')
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onOpened={handleSelectedEvent}
      onClosed={reset}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{`${robotModel ? 'Edit Robot Model' : 'Add Robot Model'}`}</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col md={6} xs={12}>
          <Label className='form-label' for='name'>Name</Label>
          <Controller
            control={control}
            name='name'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
            )}
          />
          {errors.name && <FormFeedback>Please enter a Name</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='description'>Description</Label>
          <Controller
            control={control}
            name='description'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='description' value={field.value} invalid={errors.description && true} />
            )}
          />
          {errors.description && <FormFeedback>{errors.description.message}</FormFeedback>}
        </Col>

        <Col md={6} xs={12} >
          <Label className='form-label' for='modelStartDate'>Model Start Date</Label>
          <Controller
              control={control}
              name='modelStartDate'
              rules={{required: false}}
              render={({ field }) => (
                  <Flatpickr
                      id='modelStartDate'
                      className={`form-control ${errors.modelStartDate ? 'is-invalid' : ''}`}
                      value={field.value}
                      options={{ dateFormat: 'Y-m-d' }}
                      invalid={errors.modelStartDate && true}
                      {...field}
                  />
              )}
          />
          {errors.modelStartDate && <FormFeedback>Please enter a valid Model Start Date</FormFeedback>}
        </Col>
        <Col md={6} xs={12} >
          <Label className='form-label' for='modelEndDate'>Model End Date</Label>
          <Controller
              control={control}
              name='modelEndDate'
              rules={{required: false}}
              render={({ field }) => (
                  <Flatpickr
                      id='modelEndDate'
                      className={`form-control ${errors.modelEndDate ? 'is-invalid' : ''}`}
                      value={field.value}
                      options={{ dateFormat: 'Y-m-d' }}
                      invalid={errors.modelEndDate && true}
                      {...field}
                  />
              )}
          />
          {errors.modelEndDate && <FormFeedback>Please enter a valid Model End Date</FormFeedback>}
        </Col>

        <Col md={6} xs={12}>
          <Label className='form-label' for='version'>Version</Label>
          <Controller
              control={control}
              name='version'
              rules={{ required: true }}
              render={({ field }) => (
                  <Input {...field} id='version' value={field.value} invalid={errors.version && true} />
              )}
          />
          {errors.version && <FormFeedback>{errors.version.message}</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='type'>Type</Label>
          <Controller
              control={control}
              name='type'
              rules={{required: true}}
              render={({ field }) => (
                  <TypeSelect
                      className={`react-select ${errors.type ? 'is-invalid' : ''}`}
                      classNamePrefix='select'
                      id='type'
                      isClearable={false}
                      onChange={field.onChange}
                      value={getType(field.value)}
                      invalid={!!errors.type && true}
                  />
              )}
          />
          {errors.type && <FormFeedback>Please select a valid Type</FormFeedback>}
        </Col>

        <Col xs={12}>
          <Label className='form-label' for='comments'>Comments</Label>
          <Controller
              control={control}
              name='comments'
              render={({ field }) => (
                  <Input {...field} type='textarea' id='comments' rows='3' value={field.value}  />
              )}
          />
        </Col>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button disabled={store.editCreateLoading} type='submit' className='me-1' color='primary'>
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

export default AddEditRobotModel
