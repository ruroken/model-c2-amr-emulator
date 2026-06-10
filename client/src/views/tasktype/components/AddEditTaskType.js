// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'

import { createTaskType, updateTaskType } from '../store'
import { useDispatch, useSelector } from 'react-redux'

import { toast, Bounce } from 'react-toastify'

import '@styles/react/libs/react-select/_react-select.scss'
import DOMPurify from "dompurify"

const defaultValues = {
  name: '',
  description: '',
  btTemplate: ''
}
const AddEditTaskType = ({show, setShow, tasktype}) => {
  const {
    control,
    reset,
    setError,
    setValue,
    handleSubmit,
    formState: { errors }
  } = useForm({defaultValues})

  const dispatch = useDispatch()
  const store = useSelector(state => state.tasktypes)
  const onSubmit = async(data) => {
    //console.log(data)
    const params = {
      name: DOMPurify.sanitize(data.name),
      description: DOMPurify.sanitize(data.description),
      //btTemplate: DOMPurify.sanitize(data.btTemplate)
      btTemplate: data.btTemplate
    }
    const action = tasktype ? updateTaskType({...params, ttypeId: tasktype._id }) : createTaskType({...params})
    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Task Type '${data.name}' ${tasktype ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 4000, position: "top-center" })
    })
  }
  const handleSelectedEvent = () => {
    setValue('name', tasktype?.name || '')
    setValue('description', tasktype?.description || '')
    setValue('btTemplate', tasktype?.btTemplate || '')
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-xl'
      onOpened={handleSelectedEvent}
      onClosed={reset}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{`${tasktype ? 'Edit Task Type Information' : 'Add Task Type'}`}</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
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
          {errors.name && <FormFeedback>Please enter a Name</FormFeedback>}
        </Col>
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
          {errors.description && <FormFeedback>{errors.description.message}</FormFeedback>}
        </Col>
        <Col xs={12}>
        <Label className='form-label' for='btTemplate'>Behavior Tree Template</Label>
          <Controller
            control={control}
            name='btTemplate'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} type='textarea' id='btTemplate' rows='10' value={field.value} invalid={errors.btTemplate && true} />
            )}
          />
          {errors.btTemplate && <FormFeedback>{errors.btTemplate.message}</FormFeedback>}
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

export default AddEditTaskType
