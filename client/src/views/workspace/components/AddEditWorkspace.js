// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from "react"
import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'

import { createWorkspace, updateWorkspace } from '../store'
import { useDispatch } from 'react-redux'

import { toast, Bounce } from 'react-toastify'
import { selectThemeColors } from '@utils'

import '@styles/react/libs/react-select/_react-select.scss'
import { RobotSelect } from '../../components'

import { WorkspaseAreas, AddWorkspaceArea } from './WorkspaseAreas'
import DOMPurify from "dompurify"

const defaultValues = {
  name: '',
  description: '',
  robot: null,
  areas: [],
  btParams: '{}'
}
const AddEditWorkspace = ({show, setShow, store, envId}) => {

  const [showNewArea, setShowNewArea] = useState(false)

  const ws = store?.selectedWorkspace
  const {
    control,
    reset,
    setError,
    setValue,
    handleSubmit,
    getValues,
    formState: { errors, isDirty }
  } = useForm({defaultValues})

  const dispatch = useDispatch()
  const onSubmit = async(data) => {
    //console.log(data)
    const params = {
      name: DOMPurify.sanitize(data.name),
      description: DOMPurify.sanitize(data.description),
      robotId: data.robot?.value,
      btParams: DOMPurify.sanitize(data.btParams),
      areas: data.areas
    }
    const action = ws ? updateWorkspace({...params, wsId: ws._id }) : createWorkspace({...params, envId})
    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Workspace ${data.name} ${ws ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
  }
  const handleSelectedEvent = () => {
    const ws = store?.selectedWorkspace || store
    setValue('name', ws?.name || '')
    setValue('description', ws?.description || '')
    setValue('btParams', JSON.stringify(ws?.btParams))
    setValue('areas', ws?.areas || [])
  }
  const handleResetInputValues = () => {
    // for (const key in defaultValues) {
    //   setValue(key, '')
    // }
    reset()
  }

  const addArea = (area) => {
    setValue('areas', [...getValues('areas'), area], { shouldDirty: true })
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
        <h1 className='mb-1'>{`${ws ? 'Edit Workspace Information' : 'Add Workspace'}`}</h1>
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
          {errors.name && <FormFeedback>{errors.name.message}</FormFeedback>}
        </Col>
        <Col xs={12}>
          <Label className='form-label' for='description'>Description</Label>
          <Controller
            control={control}
            name='description'
            render={({ field }) => (
              <Input {...field} id='description' value={field.value} invalid={errors.description && true} />
            )}
          />
          {errors.description && <FormFeedback>{errors.description.message}</FormFeedback>}
        </Col>
        <Col xs={12}>
          <Label className='form-label' for='robot'>Robot Position</Label>
          <Controller
            control={control}
            name='robot'
            render={({ field }) => (
              <RobotSelect
                {...field}
                envId={ws?.environment?._id || envId}
                id='robot' 
                className='react-select'
                classNamePrefix='select'
                isClearable={true}
                invalid={errors.robot && true}
              />
            )}
          />
          {errors.robot && <FormFeedback>{errors.robot.message}</FormFeedback>}
        </Col>
        <Col xs={12}>
          <Label className='form-label'>Areas</Label>
          <Controller
            control={control}
            name='areas'
            render={({ field }) => (
              <WorkspaseAreas  {...field} setShowNewArea={setShowNewArea}/>
            )}
          />
        </Col>
        <Col xs={12}>
        <Label className='form-label' for='btParams'>Behavior Tree Parameters</Label>
          <Controller
            control={control}
            name='btParams'
            render={({ field }) => (
              <Input {...field} type='textarea' id='btParams' rows='5' value={field.value} invalid={errors.btParams && true} />
            )}
          />
          {errors.btParams && <FormFeedback>{errors.btParams.message}</FormFeedback>}
        </Col>
        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button disabled={store?.editCreateLoading || !isDirty} type='submit' className='me-1' color='primary'>
            {store?.editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
          </Button>
          <Button type='reset' color='secondary' outline onClick={() => setShow(false)}>
            Discard
          </Button>
        </Col>
      </Row>
      <AddWorkspaceArea show={showNewArea} setShow={setShowNewArea} addArea={addArea}/>
    </ModalBody>
    </Modal>

  )
}

export default AddEditWorkspace
