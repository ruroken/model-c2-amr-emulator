// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'
import { createItem, updateItem } from '../store'
import { useDispatch } from 'react-redux'
import Select from 'react-select'
import { selectThemeColors, amIAdmin, getGripperPressure } from '@utils'
import {CompanySelect, GripperPressureSelect} from '../../components'

import { toast, Bounce } from 'react-toastify'

import '@styles/react/libs/react-select/_react-select.scss'

import { shapeOptions, getShapeHint} from './'
import DOMPurify from "dompurify"

const defaultValues = {
  name: '',
  detectionLabel: '',
  description: '',
  shapeHint: getShapeHint(),
  weight: 0,
  pressure: 0
}

const AddEditItem = ({show, setShow, item}) => {
  const [disableSubmit, setDisableSubmit] = useState(false)

  const {
    control,
    reset,
    setValue,
    handleSubmit,
    formState: { errors }
  } = useForm({defaultValues})

  const dispatch = useDispatch()

  const onSubmit = async(data) => {
    setDisableSubmit(true)
    //console.log(data)
    const params = {
      name: DOMPurify.sanitize(data.name),
      detectionLabel: DOMPurify.sanitize(data.detectionLabel),
      description: DOMPurify.sanitize(data.description),
      shapeHint: data.shapeHint.value,
      companyId: data.company.value,
      weight: DOMPurify.sanitize(data.weight),
      pressure: data.pressure?.value
    }
    const action = item ? updateItem({...params, itemId: item._id }) : createItem({...params})
    dispatch(action).unwrap().then((/*res*/) => {
      setDisableSubmit(false)
      setShow(false)
      toast.success(`Item ${data.name} ${item ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      setDisableSubmit(false)
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
  }
  const handleSelectedEvent = () => {
//    console.log('AddEditItem.handleSelectedEvent', item)
    setValue('name', item?.name || '')
    setValue('detectionLabel', item?.detectionLabel || '')
    setValue('description', item?.description || '')
    setValue('shapeHint', getShapeHint(item))
    setValue('company', item?.company ? {value: item.company._id, label: item.company.name} : null)
    setValue('weight', item?.weight || 0)
    setValue('pressure', {value: item?.pressure, label: getGripperPressure(item?.pressure).label})
  }
  return (
    <Modal
      backdrop="static"
      keyboard={false} 
      modalClassName="modal-dialog-backdrop"
      isOpen={show} toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onOpened={handleSelectedEvent}
      onClosed={reset}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{`${item ? 'Edit Item Information' : 'Add Item'}`}</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
       <Col md={6} xs={12}>
          <Label className='form-label' for='name'>Name</Label>
          <Controller
            control={control}
            name='name'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='name' invalid={errors.name && true} />
            )}
          />
          {errors.name && <FormFeedback>Please enter a valid Item Name</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='detectionLabel'>Model Detection Label</Label>
          <Controller
            control={control}
            name='detectionLabel'
            rules={{ required: true, pattern: /^[a-z][a-z0-9_-]*$/ }}
            render={({ field }) => (
              <Input {...field} id='detectionLabel' invalid={errors.detectionLabel && true} />
            )}
          />
          {errors.detectionLabel && <FormFeedback>Please enter a valid Detection Label <br/>use lowercase letters, digits, underscore, dash</FormFeedback>}
        </Col>
        <Col xs={12}>
          <Label className='form-label' for='description'>Description</Label>
          <Controller
            control={control}
            name='description'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='description' invalid={errors.description && true} />
            )}
          />
          {errors.description && <FormFeedback>Please enter a valid Item Description</FormFeedback>}
        </Col>

        {amIAdmin() && <Col xs={12}>
            <Label className='form-label' for='company'>Company</Label>
            <Controller
              name='company'
              control={control}
              rules={{ required: true }}
              render={({ field }) => (
                <CompanySelect
                  {...field}
                  id='company'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={true}
                  invalid={errors.company && true}
                />
              )}
              />
            {errors.company && <FormFeedback>Please select Company to assign an Item</FormFeedback>}
        </Col>}
        <Col md={4} xs={12}>
          <Label className='form-label' for='shapeHint'>Shape Hint</Label>
          <Controller
              name='shapeHint'
              control={control}
              render={({ field }) => (
                <Select
                  id='shapeHint'
                  className='react-select'
                  classNamePrefix='select'
                  options={shapeOptions}
                  isClearable={false}
                  {...field}
                />
              )}
          />
          {errors.shapeHint && <FormFeedback>{errors.shapeHint.message}</FormFeedback>}
        </Col>
        <Col md={4} xs={12}>
          <Label className="form-label" for="pressure">Gripper Pressure</Label>
          <Controller
            name="pressure"
            control={control}
            rules={{required: true}}
            render={({ field }) => (
              <GripperPressureSelect
                {...field}
                invalid={errors.pressure && true}
                className='react-select'
                classNamePrefix='select'
              />
            )}
          />
          {errors.pressure && <FormFeedback>Please provide Gripper Pressure</FormFeedback>}
        </Col>
        <Col md={4} xs={12}>
          <Label className="form-label" for="weight">Estimated Weight</Label>
          <Controller
            name="weight"
            control={control}
            render={({ field }) => (
              <Input type="number" {...field} value={field.value} id="weight" />
            )}
          />
        </Col>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button disabled={disableSubmit} type='submit' className='me-1' color='primary'>
            {disableSubmit ? <Spinner size="sm"/> : 'Submit'}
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

export default AddEditItem
