// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect, useMemo, useState } from "react"
import {
  Modal,
  ModalHeader,
  ModalBody,
  Row,
  Col,
  Label,
  FormFeedback,
  Button,
  Input,
  Spinner
} from "reactstrap"
import { toast, Bounce } from 'react-toastify'
import { useForm, Controller } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'

import { selectThemeColors, amIAdmin } from '@utils'
import { createTaskTemplate, updateTaskTemplate } from '../store'
import {
  CompanySelect,
  EnvironmentSelect,
  WorkspaceSelect,
  ItemSelect,
  TaskTypeSelect,
  PriorityStatusSelect
} from "../../components"
import { getTaskPriority } from "./index"

import '@styles/react/libs/react-select/_react-select.scss'
import DOMPurify from "dompurify"


const AddEditTaskTemplate = ({show, setShow, taskTemplate, companyId}) => {
  const env = (taskTemplate?.source ? {
    value: taskTemplate.source.environment._id,
    label: taskTemplate?.source.environment.name
  } : (taskTemplate?.destination ? {
    value: taskTemplate.destination.environment._id,
    label: taskTemplate?.destination.environment.name
  } : null))
  const { editCreateLoading } = useSelector(state => state.tasktemplate)

  const defaultValues = useMemo(() => ({
    priority: getTaskPriority(),
    environment: env,
    sourceWs: taskTemplate?.source && {value: taskTemplate.source._id, label: taskTemplate?.source.name},
    destWs: taskTemplate?.destination && {value: taskTemplate.destination._id, label: taskTemplate?.destination.name},
    item: taskTemplate?.item && {label: taskTemplate.item.name, value: taskTemplate.item._id},
    name: taskTemplate?.name || '',
    type: taskTemplate?.type && {label: taskTemplate.type.name, value: taskTemplate.type._id},
    company: taskTemplate?.company && {value: taskTemplate.company._id, label: taskTemplate.company.name}
  }), [taskTemplate])

  const {
    control,
    reset,
    handleSubmit,
    watch,
    formState: {errors, isDirty}
  } = useForm({
    defaultValues,
    mode: 'onChange'
  })
  const company = watch('company')
  const envId = watch('environment')
  const dispatch = useDispatch()

  const onSubmit = async (data) => {
    const params = {
      name: DOMPurify.sanitize(data.name),
      itemId: data.item.value,
      sourceId: data.sourceWs.value,
      destinationId: data.destWs.value,
      priority: data.priority?.value || 2,
      ttypeId: data.type?.value
    }
    const action = (taskTemplate && taskTemplate._id) ? updateTaskTemplate({
      ...params,
      taskTemplateId: taskTemplate._id
    }) : createTaskTemplate({...params, companyId: company?.value || companyId})
    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Task Template ${taskTemplate?.name || ''} ${(taskTemplate && taskTemplate._id) ? 'updated' : 'created'}`,
        {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    })
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      onOpened={() => reset(defaultValues)}
      className='modal-dialog-centered modal-lg'
      onClosed={reset}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}/>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1
            className='mb-1'>{`${(taskTemplate && taskTemplate._id) ? 'Edit Task Template Information' : 'Add Task Template'}`}</h1>
        </div>
        <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
          <Col xs={12}>
            <Label className='form-label' for='name'>Name</Label>
            <Controller
              control={control}
              name='name'
              rules={{required: true}}
              render={({field}) => (
                <Input {...field} id='name' value={field.value} invalid={errors.name && true}/>
              )}
            />
            {errors.name && <FormFeedback>Please enter a valid Task Template Name</FormFeedback>}
          </Col>

          {amIAdmin() && <Col xs={12}>
            <Label className='form-label' for='company'>Company</Label>
            <Controller
              name='company'
              control={control}
              rules={{required: true}}
              render={({field}) => (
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
            {errors.company && <FormFeedback>Please select Company to assign Task Template</FormFeedback>}
          </Col>}

          <Col xs={6}>
            <Label className='form-label' for='type'>Type</Label>
            <Controller
              name="type"
              control={control}
              rules={{required: true}}
              render={({field}) => (
                <TaskTypeSelect
                  {...field}
                  id='type'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                  invalid={errors.type && true}
                />
              )}
            />
          </Col>
          <Col xs={6}>
            <Label className='form-label' for='item'>Item</Label>
            <Controller
              name="item"
              control={control}
              rules={{required: true}}
              render={({field}) => (
                <ItemSelect
                  {...field}
                  companyId={company?.value || companyId}
                  id='item'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                  invalid={errors.item && true}
                />
              )}
            />
          </Col>
          <Col xs={6}>
            <Label className='form-label' for='priority'>Priority</Label>
            <Controller
              control={control}
              name='priority'
              rules={{required: true}}
              render={({field}) => (
                <PriorityStatusSelect
                  {...field}
                  id='priority'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                />
              )}
            />
          </Col>
          <Col xs={6}>
            <Label className='form-label' for='environment'>Environment</Label>
            <Controller
              name="environment"
              control={control}
              rules={{required: true}}
              render={({field}) => (
                <EnvironmentSelect
                  {...field}
                  companyId={company?.value || companyId}
                  id='environment'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                  invalid={errors.environment && true}
                />
              )}
            />
          </Col>
          <Col xs={6}>
            <Label className='form-label' for='sourceWs'>Source Workspace</Label>
            <Controller
              name="sourceWs"
              control={control}
              rules={{required: true}}
              render={({field}) => (
                <WorkspaceSelect
                  {...field}
                  envId={envId?.value}
                  id='sourceWs'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                  invalid={errors.sourceWs && true}
                />
              )}
            />
          </Col>
          <Col xs={6}>
            <Label className='form-label' for='destWs'>Destination Workspace</Label>
            <Controller
              name="destWs"
              control={control}
              rules={{required: true}}
              render={({field}) => (
                <WorkspaceSelect
                  {...field}
                  envId={envId?.value}
                  id='destWs'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                  invalid={errors.destWs && true}
                />
              )}
            />
          </Col>
          <Col xs={12} className='text-center mt-2 pt-50'>
            <Button
              disabled={!isDirty || editCreateLoading}
              type='submit'
              className='me-1'
              color='primary'
            >
              {editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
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

export default AddEditTaskTemplate
