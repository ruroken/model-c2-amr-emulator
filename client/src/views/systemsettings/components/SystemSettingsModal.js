// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useEffect, useState} from "react"
import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback, Spinner} from "reactstrap"
import {useForm, Controller} from 'react-hook-form'
import {Editor} from "react-draft-wysiwyg"
import {EditorState, convertToRaw, ContentState} from 'draft-js'
import draftToHtml from 'draftjs-to-html'
import htmlToDraft from "html-to-draftjs"
import {Bounce, toast} from "react-toastify"

import Select from 'react-select'
import SystemSettings from "../../../services/SystemSettings"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"

import '@styles/react/libs/flatpickr/flatpickr.scss'
import '@styles/react/libs/react-select/_react-select.scss'
import "react-draft-wysiwyg/dist/react-draft-wysiwyg.css"
import DOMPurify from "dompurify"


const SystemSettingsModal = ({show = false, setShow = () => {}}) => {
  const [editorState, setEditorState] = useState((EditorState.createEmpty()))
  const [options, setOptions] = useState({})
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [optionsLoading, setOptionsLoading] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)

  const defaultValues = {
    dateFormat: '',
    timeFormat: '',
    numberFormat: '',
    inactivityTimeout: '',
    showLoginMessage: false,
    loginMessage: '',
    measurement: ''
  }

  const {
    control,
    handleSubmit,
    reset,
    setValue
  } = useForm({defaultValues})

  const getEditorStateFromProps = (html) => {
    const {contentBlocks, entityMap} = htmlToDraft(html)
    const contentState = ContentState.createFromBlockArray(contentBlocks, entityMap)
    const editorStates = EditorState.createWithContent(contentState)
    setEditorState(editorStates)
  }

  const onEditorStateChange = (editorState) => {
    setEditorState(editorState)
    setValue('loginMessage', draftToHtml(convertToRaw(editorState.getCurrentContent())))
  }

  const getSettings = async () => {
    setSettingsLoading(true)
    try {
      const res = await new SystemSettings().getSettings()
      const data = {
        ...res.data,
        dateFormat: {label: res.data.dateFormat, value: res.data.dateFormat},
        timeFormat: {label: res.data.timeFormat, value: res.data.timeFormat},
        numberFormat: {label: res.data.numberFormat, value: res.data.numberFormat},
        inactivityTimeout: {label: res.data.inactivityTimeout, value: res.data.inactivityTimeout},
        measurement: { label: res.data.measurement, value: res.data.measurement }
      }
      reset(data)
      getEditorStateFromProps(res.data.loginMessage)

    } catch (err) {
      toast.error(err || 'Error', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    } finally {
      setSettingsLoading(false)
    }
  }

  const getOptions = async () => {
    setOptionsLoading(true)
    try {
      const res = await SystemSettings.getSettingsOptions()
      setOptions(res.data)
    } catch (err) {
      toast.error(err || 'Error', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    } finally {
      setOptionsLoading(false)
    }
  }

  const onSubmit = async (data) => {
    setUpdateLoading(true)
    try {
      const params = {
        dateFormat: data.dateFormat?.value,
        timeFormat: data.timeFormat?.value,
        numberFormat: data.numberFormat?.value,
        inactivityTimeout: data.inactivityTimeout?.value,
        showLoginMessage: data.showLoginMessage,
        loginMessage: DOMPurify.sanitize(data.loginMessage),
        measurement: data.measurement?.value
      }

      await new SystemSettings().setSettings(params)

      toast.success('Settings updated', {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 2000,
        position: "top-center"
      })
    } catch (err) {
      toast.error(err || 'Error', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    } finally {
      setUpdateLoading(false)
      setShow(false)
    }
  }

  const onOpened = () => {
    Promise.all([getSettings(), getOptions()])
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      onOpened={onOpened}
      className='modal-dialog-centered modal-lg'
    >
      <ModalHeader className='bg-transparent' toggle={show ? () => setShow(false) : () => {}} />
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>System Settings</h1>
        </div>
        {settingsLoading ? <LoadingSpinner/> : (
          <>
            <Row tag="form" onSubmit={handleSubmit(onSubmit)} className='gy-1 pt-75'>
              <Col xs={4}>
                <Label for="dateFormat" className="form-label">Date Format</Label>
                <Controller
                  name="dateFormat"
                  control={control}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      {...field}
                      classNamePrefix='select'
                      isLoading={optionsLoading}
                      options={options.dateFormat}
                    />
                  )}
                />
              </Col>

              <Col xs={4}>
                <Label for="timeFormat" className="form-label">Time Format</Label>
                <Controller
                  name="timeFormat"
                  control={control}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      {...field}
                      classNamePrefix='select'
                      isLoading={optionsLoading}
                      options={options.timeFormat}
                    />
                  )}
                />
              </Col>

              <Col xs={4}>
                <Label for="numberFormat" className="form-label">Number Format</Label>
                <Controller
                  name="numberFormat"
                  control={control}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      {...field}
                      classNamePrefix='select'
                      isLoading={optionsLoading}
                      options={options.numberFormat}
                    />
                  )}
                />
              </Col>
              <Col xs={4}>
                <Label className="form-label">Measurement units</Label>
                <Controller
                  name="measurement"
                  control={control}
                  rules={{required: true}}
                  render={({ field }) => (
                    <Select
                      {...field}
                      classNamePrefix="select"
                      isLoading={optionsLoading}
                      options={options.measurement}
                    />
                  )}
                />
              </Col>
              <Col xs={4}>
                <Label className='form-label' for='inactivityTimeout'>Inactivity Timeout (mins)</Label>
                <Controller
                  control={control}
                  name='inactivityTimeout'
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      {...field}
                      classNamePrefix='select'
                      isLoading={optionsLoading}
                      options={options.inactivityTimeout}
                    />
                  )}
                />
              </Col>
              <Col md={12} xs={12} className='zindex-0'>
                <Controller
                  control={control}
                  name='showLoginMessage'
                  render={({field}) => (
                    <div className='form-check mb-1'>
                      <Input type='checkbox' id='showLoginMessage' {...field} checked={field.value}/>
                      <Label className='form-check-label' for='showLoginMessage'>
                        Show login message
                      </Label>
                    </div>
                  )}
                />

                <Editor
                  id='loginMessage'
                  editorState={editorState}
                  wrapperClassName="rdw-wrapper-class"
                  editorClassName="rdw-editor-class"
                  onEditorStateChange={onEditorStateChange}
                />
              </Col>

              <Col xs={12} className='text-center mt-2 pt-50'>
                <Button type='submit' className='me-1' color='primary'>
                  {updateLoading ? <Spinner size="sm"/> : 'Submit'}
                </Button>
                <Button type='reset' color='secondary' outline onClick={() => setShow(false)}>
                  Discard
                </Button>
              </Col>
            </Row>
          </>
        )}
      </ModalBody>
    </Modal>

  )
}

export default SystemSettingsModal
