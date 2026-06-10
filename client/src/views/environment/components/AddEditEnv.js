// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from "react"
import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'

import { createEnvironment, updateEnvironment } from '../store'
import { useDispatch } from 'react-redux'

import { toast, Bounce } from 'react-toastify'
import DOMPurify from 'dompurify'

import '@styles/react/libs/react-select/_react-select.scss'

const defaultValues = {
  name: '',
  description: ''
}
const AddEditEnv = ({show, setShow, env, companyId}) => {
  const [disableSubmit, setDisableSubmit] = useState(false)

  const {
    control,
    reset,
    setError,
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
      description: DOMPurify.sanitize(data.description)
    }
    const action = env ? updateEnvironment({...params, envId: env._id }) : createEnvironment({...params, companyId})
    dispatch(action).unwrap().then((/*res*/) => {
      setDisableSubmit(false)
      setShow(false)
      toast.success(`Environmnet ${data.name} ${env ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      setDisableSubmit(false)
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
  }
  const handleSelectedEvent = () => {
    setValue('name', env?.name || '')
    setValue('description', env?.description || '')
  }
  const handleResetInputValues = () => {
    // for (const key in defaultValues) {
    //   setValue(key, '')
    // }
    reset()
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onOpened={handleSelectedEvent}
      onClosed={handleResetInputValues}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{`${env ? 'Edit Environment Information' : 'Add Environment'}`}</h1>
      </div>
      <Col xs={12}>
          <Label className='form-label' for='name'>Name</Label>
          <Controller
            control={control}
            name='name'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
            )}
          />
          {errors.name && <FormFeedback>Please enter a valid Name</FormFeedback>}
        </Col>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col xs={12}>
          <Label className='form-label' for='description'>Description</Label>
          <Controller
            control={control}
            name='description'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='description' value={field.value} invalid={errors.description && true} />
            )}
          />
          {errors.description && <FormFeedback>Please enter a valid Description</FormFeedback>}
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

export default AddEditEnv
