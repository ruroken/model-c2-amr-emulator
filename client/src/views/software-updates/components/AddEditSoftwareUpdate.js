// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'

import {createSoftwareUpdate, updateSoftwareUpdate} from '../store'
import { useDispatch, useSelector } from 'react-redux'

import { toast, Bounce } from 'react-toastify'
import Flatpickr from "react-flatpickr"
import {RobotModelMultiSelect, robotModelOptions} from "../../robot/components"

import '@styles/react/libs/react-select/_react-select.scss'
import DOMPurify from "dompurify"

const AddEditSoftwareUpdate = ({show = false, setShow = () => {}, softwareUpdate = null}) => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.softwareUpdates)
  const storeModels = useSelector(state => state.robotmodels)
  const modelOptions = robotModelOptions(storeModels.data)

  const getRobotModelArray = (valuesArray) => {
    return  valuesArray.map((value) => modelOptions.find((option) => option.label === value))
  }

  const defaultValues = {
    date: softwareUpdate?.date || '',
    version:  softwareUpdate?.version || '',
    robots: softwareUpdate?.robots ? getRobotModelArray(softwareUpdate.robots) : [],
    file: softwareUpdate?.file || '',
    notes: softwareUpdate?.notes || ''
  }

  const {
    control,
    reset,
    register,
    getValues,
    setError,
    setValue,
    handleSubmit,
    formState: { errors, isValid }
  } = useForm({defaultValues})

  const onSubmit = async(data) => {
    const selectedRobotModels = data.robots.map(robot => robot.label)

    const params = {
      date: data.date,
      version:  DOMPurify.sanitize(data.version),
      robots: selectedRobotModels,
      file: DOMPurify.sanitize(data.file),
      notes: DOMPurify.sanitize(data.notes),
      public: data.public
    }

    const action = (softwareUpdate && softwareUpdate._id) ? updateSoftwareUpdate({
      ...params,
      id: softwareUpdate._id
    }) : createSoftwareUpdate({
      ...params
    })

    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Software Update '${data.version}' ${softwareUpdate ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 4000, position: "top-center" })
    })
  }

  const handleSelectedEvent = () => {
    setValue('date', softwareUpdate?.date || '')
    setValue('version', softwareUpdate?.version || '')
    setValue('robots', softwareUpdate?.robots ? getRobotModelArray(softwareUpdate.robots) : [])
    setValue('file', softwareUpdate?.file || '')
    setValue('notes', softwareUpdate?.notes || '')
    setValue('public', softwareUpdate?.public || false)
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onOpened={handleSelectedEvent}
      onClosed={() => reset(defaultValues)}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{softwareUpdate ? 'Edit Software Update' : 'Add Software Update'}</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col md={6} xs={12} >
          <Label className='form-label' for='date'>Software Update Release Date</Label>
          <Controller
              control={control}
              name='date'
              rules={{required: false}}
              render={({ field }) => (
                  <Flatpickr
                      id='date'
                      className={`form-control ${errors.date ? 'is-invalid' : ''}`}
                      value={field.value}
                      options={{ dateFormat: 'Y-m-d' }}
                      invalid={errors.date && true}
                      {...field}
                  />
              )}
          />
          {errors.date && <FormFeedback>Please enter a valid Software Update Release Date</FormFeedback>}
        </Col>

        <Col md={6} xs={12}>
          <Label className='form-label' for='version'>Software Update Version</Label>
          <Controller
            control={control}
            name='version'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='version' value={field.value} invalid={errors.version && true} />
            )}
          />
          {errors.version && <FormFeedback>Please enter a Software Update Version</FormFeedback>}
        </Col>

        <Col md={6} xs={12}>
          <Label className='form-label' for='robots'>Compatible Robots</Label>
          <Controller
              control={control}
              name='robots'
              rules={{required: true}}
              render={({ field }) => (
                  <RobotModelMultiSelect
                      {...field}
                      className={`react-multi-select ${errors.robots ? 'is-invalid' : ''}`}
                      classNamePrefix='select'
                      id='robots'
                      invalid={!!errors.robots && true}
                      value={field.value}
                      onChange={field.onChange}
                      options={modelOptions}
                  />
              )}
          />
          {errors.robots && <FormFeedback>Please select a valid Robot Models</FormFeedback>}
        </Col>

        <Col md={6} xs={12}>
          <Label className='form-label' for='file'>Update File Path (Amazon S3)</Label>
          <Controller
            control={control}
            name='file'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='file' value={field.value} invalid={errors.file && true} />
            )}
          />
          {errors.file && <FormFeedback>Please enter a Update File Path (Amazon S3)</FormFeedback>}
        </Col>

        <Col xs={12}>
          <Label className='form-label' for='notes'>Release Notes</Label>
          <Controller
              control={control}
              name='notes'
              render={({ field }) => (
                  <Input {...field} type='textarea' id='notes' rows='3' value={field.value}  />
              )}
          />
        </Col>
        <Col md={6} xs={12} className="d-flex justify-content-between width-200 mt-2">
          <Controller
              control={control}
              name='public'
              render={({field}) => (
                  <div className='form-check mb-1'>
                    <Input type='checkbox' id='public' {...field} checked={field.value}/>
                    <Label className='form-check-label' for='public'>
                      Public
                    </Label>
                  </div>
              )}
          />
        </Col>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button disabled={store.loading} type='submit' className='me-1' color='primary'>
            {store.loading ? <Spinner size="sm"/> : 'Submit'}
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

export default AddEditSoftwareUpdate
