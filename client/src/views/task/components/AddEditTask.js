// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useRef, useState} from "react"
import {
  Modal,
  ModalHeader,
  ModalBody,
  Row,
  Col,
  Label,
  Button,
  Input,
  Spinner,
  InputGroup,
  InputGroupText
} from "reactstrap"
import Flatpickr from "react-flatpickr"
import {useForm, Controller} from 'react-hook-form'
import {createTask, updateTask} from '../store'
import {useDispatch, useSelector} from 'react-redux'
import {toast, Bounce} from 'react-toastify'
import {ImCross} from "react-icons/im"
import {FaCalendar} from "react-icons/fa"

import {
  EnvironmentSelect,
  WorkspaceSelect,
  ItemSelect,
  TaskTypeSelect,
  PriorityStatusSelect,
  WorkspaceAreaSelect
} from "../../components"
import {getTaskPriority, canEditTask} from "../components"
import {formatDateTime, TimeFormat} from "../../../utility/Utils"

import '@styles/react/libs/react-select/_react-select.scss'
import DOMPurify from "dompurify"


const defaultValues = {
  priority: getTaskPriority(),
  environment: null,
  sourceWs: null,
  destWs: null,
  item: null,
  comments: '',
  type: null,
  startAt: null
}

const AddEditTask = ({show, setShow, task, companyId, envView}) => {
  const [envId, setEnvId] = useState(null)
  const [srcWsId, setSrcWsId] = useState(null)
  const [dstWsId, setDstWsId] = useState(null)
  const [disableSubmit, setDisableSubmit] = useState(false)
  const {userData: {settings}} = useSelector(state => state.auth)

  const {
    control,
    reset,
    handleSubmit,
    setValue,
    getValues,
    formState: {errors, isValid}
  } = useForm({
    defaultValues,
    mode: 'onChange'
  })
  const dispatch = useDispatch()

  const onSubmit = async (data) => {

    // if (!isValid) {
    //   return
    // }
    setDisableSubmit(true)
    const params = {
      comments: DOMPurify.sanitize(data.comments),
      itemId: data.item.value,
      sourceId: data.sourceWs.value,
      destinationId: data.destWs.value,
      priority: data.priority?.value || 2,
      ttypeId: data.type?.value,
      startAt: data.startAt,
      source_area: data.srcWsArea?.value,
      destination_area: data.dstWsArea?.value
    }
    const action = (task && task._id) ? updateTask({...params, taskId: task._id}) : createTask({...params, companyId})
    dispatch(action).unwrap().then((/*res*/) => {
      setDisableSubmit(false)
      setShow(false)
      toast.success(`Task ${task?.name || ''} ${(task && task._id) ? 'updated' : 'created'}`,
        {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      setDisableSubmit(false)
      toast.error(err || 'Error', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    })
  }

  const handleSelectedEvent = () => {
    setValue('comments', task?.comments || '')
    setValue('priority', getTaskPriority(task))
    const env = envView?.name && envView?.value ? {
      value: envView._id,
      label: envView.name
    } : (task?.source ? {
      value: task.source.environment._id,
      label: task?.source.environment.name
    } : (task?.destination ? {
      value: task.destination.environment._id,
      label: task?.destination.environment.name
    } : null))
    setEnvId(env?.value)
    setSrcWsId(task?.source?._id)
    setDstWsId(task?.destination?._id)
    setValue('environment', env)
    setValue('sourceWs', task?.source ? {value: task.source._id, label: task?.source.name} : null)
    setValue('destWs', task?.destination ? {value: task.destination._id, label: task?.destination.name} : null)
    setValue('item', task?.item ? {label: task.item.name, value: task.item._id} : null)
    setValue('type', task?.type ? {label: task.type.name, value: task.type._id} : null)
    if (task?.startAt) {
      setValue('startAt', Math.max(new Date(task.startAt), new Date()))
    }

    if (task?.source_area) {
      setValue('srcWsArea', { label: task.source_area.name, value: task.source_area })
    }
    if (task?.destination_area) {
      setValue('dstWsArea', { label: task.destination_area.name, value: task.destination_area })
    }
  }

  return (
    <>
      <Modal
        backdrop="static"
        keyboard={false}
        modalClassName="modal-dialog-backdrop"
        isOpen={show}
        toggle={() => setShow(!show)}
        className='modal-dialog-centered modal-lg'
        onClosed={reset}
        onOpened={handleSelectedEvent}
      >
        <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}/>
        <ModalBody className='px-sm-5 mx-50 pb-5'>
          <div className='text-center mb-2'>
            <h1 className='mb-1'>{`${(task && task._id) ? 'Edit Task Information' : 'New Task'}`}</h1>
          </div>
          <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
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
                    companyId={companyId}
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
                    id='priority'
                    className='react-select'
                    classNamePrefix='select'
                    isClearable={false}
                    {...field}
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
                    companyId={companyId || task?.company?._id}
                    onChange={(e) => {
                      if (envId !== e.value) {
                        setValue('sourceWs', null)
                        setValue('destWs', null)
                        setEnvId(e.value)
                      }
                      field.onChange(e)
                    }}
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
                    envId={envId}
                    onChange={(e) => {
                      if (srcWsId !== e.value) {
                        setValue('srcWsArea', null)
                        setSrcWsId(e.value)
                      }
                      field.onChange(e)
                    }}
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
                    envId={envId}
                    onChange={(e) => {
                      if (dstWsId !== e.value) {
                        setValue('dstWsArea', null)
                        setDstWsId(e.value)
                      }
                      field.onChange(e)
                    }}
                    id='destWs'
                    className='react-select'
                    classNamePrefix='select'
                    isClearable={false}
                    invalid={errors.destWs && true}
                  />
                )}
              />
            </Col>
            <Col xs={6}>
              <Label className='form-label' for='srcWsArea'>Source Workspace Area</Label>
              <Controller
                name="srcWsArea"
                control={control}
                render={({field}) => (
                  <WorkspaceAreaSelect
                    {...field}
                    wsId={srcWsId}
                    id='srcWsArea'
                    className='react-select'
                    classNamePrefix='select'
                    isClearable={true}
                  />
                )}
              />
            </Col>
            <Col xs={6}>
              <Label className='form-label' for='dstWsArea'>Destination Workspace Area</Label>
              <Controller
                name="dstWsArea"
                control={control}
                render={({field}) => (
                  <WorkspaceAreaSelect
                    {...field}
                    wsId={dstWsId}
                    id='dstWsArea'
                    className='react-select'
                    classNamePrefix='select'
                    isClearable={true}
                  />
                )}
              />
            </Col>
            {(!task || task.status === 'pending') && (
            <Col xs={6}>
              <Label className='form-label' for='startAt'>Schedule Start At</Label>
              <Controller
                name="startAt"
                control={control}
                render={({field}) => (
                  <Flatpickr
                    {...field}
                    onChange={([date]) => field.onChange(date)}
                    options={{
                      enableTime: true,
                      minDate: 'today',
                      maxDate: new Date().fp_incr(10),
                      minuteIncrement: 5,
                      wrap: true,
                      position: 'above',
                      time_24hr: settings?.timeFormat !== TimeFormat.hisA,
                      altInput: true,
                      formatDate: (date) => formatDateTime(date, settings?.dateFormat, settings?.timeFormat)
                    }}>
                    <InputGroup>
                      <Input id='startAt' placeholder="Select Date..." data-input />
                      <InputGroupText data-clear>
                        <ImCross size={11} className="cursor-pointer outline-none"/>
                      </InputGroupText>
                      <InputGroupText data-toggle>
                        <FaCalendar size={16} className="cursor-pointer outline-none" />
                      </InputGroupText>
                    </InputGroup>
                  </Flatpickr>
                )}
              />
            </Col>
            )}
            <Col xs={12}>
              <Label className='form-label' for='comments'>Comments</Label>
              <Controller
                control={control}
                name='comments'
                render={({field}) => (
                  <Input {...field} type='textarea' id='comments' rows='2' onChange={field.onChange}
                         invalid={errors.comments && true}/>
                )}
              />
            </Col>
            <Col xs={12} className='text-center mt-2 pt-50 position-relative'>
              {(!task || canEditTask(task)) && <Button
                disabled={disableSubmit}
                type='submit'
                className='me-1'
                color='primary'
              >
                {disableSubmit ? <Spinner size="sm"/> : 'Submit'}
              </Button>}
              <Button type='reset' color='secondary' outline onClick={() => setShow(false)}>
                Discard
              </Button>
            </Col>
          </Row>
        </ModalBody>
      </Modal>
    </>
  )
}

export default AddEditTask
