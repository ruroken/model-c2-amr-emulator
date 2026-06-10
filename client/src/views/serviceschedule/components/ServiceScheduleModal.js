// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import { useForm, Controller } from 'react-hook-form'
import { Editor } from "react-draft-wysiwyg"
import { EditorState, convertToRaw, ContentState } from 'draft-js'
import draftToHtml from 'draftjs-to-html'
import htmlToDraft from 'html-to-draftjs'
import "react-draft-wysiwyg/dist/react-draft-wysiwyg.css"

import '@styles/react/libs/flatpickr/flatpickr.scss'
import '@styles/react/libs/react-select/_react-select.scss'
import {useEffect, useState} from "react"

import {getRobotModel, robotModelOptions, RobotModelSelect} from "../../robot/components"
import Select from 'react-select'
import { updateServiceSchedule, createServiceSchedule } from '../store'
import {useDispatch, useSelector} from "react-redux"
import axios from "axios"
import {Bounce, toast} from "react-toastify"
import {robotmodelsList} from "../../robotmodels/store"
import DOMPurify from "dompurify"

const ServiceScheduleModal = ({serviceSchedule, show = false, setShow = () => {}}) => {
    const [editorState, setEditorState] = useState((EditorState.createEmpty()))
    const [intervalTypeOptions, setIntervalTypeOptions] = useState([])
  const storeModels = useSelector(state => state.robotmodels)
  const dispatch = useDispatch()

  const modelOptions = robotModelOptions(storeModels.data)

  const getEditorStateFromProps = (html) => {
    const { contentBlocks, entityMap } = htmlToDraft(html)
    const contentState = ContentState.createFromBlockArray(contentBlocks, entityMap)
    const editorStates = EditorState.createWithContent(contentState)
    setEditorState(editorStates)
  }

  const defaultValues = {
    robot: serviceSchedule?.robot ? getRobotModel({modelId: serviceSchedule.robot, list: modelOptions}) : null,
    name: serviceSchedule?.name || '',
    intervalTime: serviceSchedule?.intervalTime || '',
    intervalType: serviceSchedule?.intervalType ? intervalTypeOptions.filter((item) => item.label === serviceSchedule.intervalType)[0] : null,
    recurrent: serviceSchedule?.recurrent || false,
    instructions: serviceSchedule?.instructions || '<p></p>',
    costEstimate: serviceSchedule?.costEstimate || 0
  }

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isValid }
  } = useForm({defaultValues, mode: 'onSubmit'})

  useEffect(() => {
    dispatch(
        robotmodelsList({
          for: 'select'
        })
    )
  }, [])

  useEffect(() => {
    if (show && serviceSchedule?.instructions) {
      getEditorStateFromProps(serviceSchedule.instructions)
    }

    if (!serviceSchedule?.instructions) {
      setEditorState((EditorState.createEmpty()))
    }

    const url = `/api/v1/service-schedule/types`
    axios.get(url).then((res => {
      if (res?.data) {
        setIntervalTypeOptions(res.data.map(v => ({value: v, label: v})))
      }
    })).catch((err) => {
      console.error(err)
    })
  }, [show])

    const onEditorStateChange = (editorState) => {
      setEditorState(editorState)
      setValue('instructions', draftToHtml(convertToRaw(editorState.getCurrentContent())))
    }

  const onSubmit = async(data) => {
    const params = {
      name: DOMPurify.sanitize(data.name),
      robot: data.robot.label,
      intervalTime: DOMPurify.sanitize(data.intervalTime),
      intervalType: data.intervalType.value,
      recurrent: data.recurrent,
      instructions: DOMPurify.sanitize(data.instructions),
      costEstimate: DOMPurify.sanitize(data.costEstimate)
    }

    const action = (serviceSchedule && serviceSchedule._id) ? updateServiceSchedule({
      ...params,
      id: serviceSchedule._id
    }) : createServiceSchedule({
      ...params
    })

    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Service Schedule ${serviceSchedule ? 'updated' : 'created'}`,
          {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    })
  }

  return (
      <Modal
        backdrop="static"
        keyboard={false}
        modalClassName="modal-dialog-backdrop"
        isOpen={show}
        onOpened={() => reset(defaultValues)}
        className='modal-dialog-centered modal-lg'
      >
        <ModalHeader className='bg-transparent' toggle={show ? () => setShow(false) : () => {}}></ModalHeader>
        <ModalBody className='px-sm-5 mx-50 pb-5'>
          <div className='text-center mb-2'>
            <h1 className='mb-1'>{serviceSchedule ? 'Edit Service Schedule' : 'Add Service Schedule'}</h1>
          </div>
          <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
            <Col md={4} xs={12}>
              <Label className='form-label' for='robot'>Robot Model</Label>
              <Controller
                control={control}
                name='robot'
                rules={{required: true}}
                render={({ field }) => (
                  <RobotModelSelect
                    {...field}
                    className={`react-select ${errors.robot ? 'is-invalid' : ''}`}
                    classNamePrefix='select'
                    id='robot'
                    isClearable={false}
                    invalid={!!errors.robot && true}
                    options={modelOptions || []}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.robot && <FormFeedback>Please select a valid Robot Model</FormFeedback>}
            </Col>
            <Col md={4} xs={12}>
              <Label className='form-label' for='name'>Name / Service Code</Label>
              <Controller
                control={control}
                name='name'
                rules={{required: true}}
                render={({ field }) => (
                  <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
                )}
              />
              {errors.name && <FormFeedback>Please enter a valid Name / Service Code</FormFeedback>}
            </Col>

            <Col md={4} xs={12}>
              <Label className="form-label" for="costEstimate">Service Cost Estimate</Label>
              <Controller
                control={control}
                name="costEstimate"
                render={({field}) => (
                  <Input {...field} type="number" value={field.value} id="costEstimate" />
                )}
              />
            </Col>

            <Col md={4} xs={12}>
              <Controller
                control={control}
                name='recurrent'
                render={({field}) => (
                  <div className='form-check'>
                    <Input type='checkbox' id='recurrent' {...field} checked={field.value}/>
                    <Label className='form-check-label' for='recurrent'>
                      Recurrent
                    </Label>
                  </div>
                )}
              />
            </Col>

            <Col md={4} xs={12}>
              <Label className='form-label' for='intervalType'>Interval Type</Label>
              <Controller
                control={control}
                name='intervalType'
                rules={{required: true}}
                render={({ field }) => (
                  <Select
                    {...field}
                    className={`react-select ${errors.intervalType ? 'is-invalid' : ''}`}
                    classNamePrefix='select'
                    id='intervalType'
                    options={intervalTypeOptions}
                    isClearable={false}
                    invalid={!!errors.intervalType && true}
                  />
                )}
              />
              {errors.intervalType && <FormFeedback>Please select a valid Interval Type</FormFeedback>}
            </Col>

            <Col md={4} xs={12}>
              <Label className='form-label' for='intervalTime'>Service Interval</Label>
              <Controller
                control={control}
                name='intervalTime'
                rules={{required: true}}
                render={({ field }) => (
                  <Input {...field} id='intervalTime' type='number' invalid={errors.intervalTime && true} />
                )}
              />
              {errors.intervalTime && <FormFeedback>Please enter a valid Service Interval</FormFeedback>}
            </Col>

            <Col md={12} xs={12} className='zindex-0'>
              <Label className='form-label' for='instructions'>Instructions</Label>
              <Editor
                  id='instructions'
                  editorState={editorState}
                  wrapperClassName="rdw-wrapper-class"
                  editorClassName="rdw-editor-class"
                  onEditorStateChange={onEditorStateChange}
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

export default ServiceScheduleModal
