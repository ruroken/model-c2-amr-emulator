// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, Spinner, FormFeedback} from "reactstrap"
import { useForm, Controller, useWatch } from 'react-hook-form'
import Flatpickr from 'react-flatpickr'

import {CompanySelect, EnvironmentSelect, SelectChargingStation, SelectSoftwareUpdate} from '../../components'
import { RobotModeSelect, robotModelOptions, RobotModelSelect, ApiLevelOptions, getRobotModel } from '.'

import { updateRobot, createRobot } from '../store'
import {useDispatch, useSelector} from 'react-redux'

import { toast, Slide, Bounce } from 'react-toastify'
import Select from 'react-select'

import '@styles/react/libs/flatpickr/flatpickr.scss'
import '@styles/react/libs/react-select/_react-select.scss'
import {useEffect} from "react"
import {robotmodelsList} from "../../robotmodels/store"
import DOMPurify from "dompurify"

const AddEditRobot = ({show, setShow, store, robotData}) => {
  const robot = robotData || null
  const dispatch = useDispatch()
  const storeModels = useSelector(state => state.robotmodels)

  const modelOptions = robotModelOptions(storeModels.data)

  const defaultValues = {
    name: robot?.name || '',
    model: {
      value: robot?.model?._id,
      label: robot?.model?.name
    },
    serialNumber: robot?.serialNumber || '',
    apiLevel: ApiLevelOptions.find(v => v.value === robot?.apiLevel) || ApiLevelOptions[0],
    assemblyDate: robot?.assemblyDate || new Date(),
    mode: robot?.mode,
    comments: robot?.comments || '',
    company: {
      value: robot?.company?._id,
      label: robot?.company?.name
    },
    environment: {
      value: robot?.environment?._id,
      label: robot?.environment?.name
    },
    preferredChargingStation: {
      value: robot?.preferredChargingStation?._id,
      label: robot?.preferredChargingStation?.serialNumber
    },
    softwareUpdate: {
      value: robot?.softwareUpdate?._id,
      label: robot?.softwareUpdate?.version
    }
  }

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    watch,
    formState: { errors, isValid }
  } = useForm({defaultValues, mode: 'onChange'})

  const envWatch = watch('environment')
  const companyWatch = useWatch({
    control,
    name: 'company',
    defaultValue: getValues().company,
    exact: true
  })

  useEffect(() => {
    dispatch(
        robotmodelsList({
          for: 'select'
        })
    )
  }, [])

  const onSubmit = async(data) => {
//    console.log('data', data, isValid, errors)
    if (!isValid) return

    const params = {
      envId: data.environment ? data.environment.value : 'CLEAR',
      ...(data.mode?.value ? {mode: data.mode.value} : {}),
      ...(data.model.value ? { model : data.model.value } : {}),
      name: DOMPurify.sanitize(data.name),
      serialNumber: DOMPurify.sanitize(data.serialNumber),
      assemblyDate: data.assemblyDate,
      company: data.company?.value,
      comments: DOMPurify.sanitize(data.comments),
      apiLevel: data.apiLevel ? data.apiLevel.value : 'disabled',
      preferredChargingStation: data.preferredChargingStation?.value,
      softwareUpdate: data.softwareUpdate?.value
    }
    const action = robot ? updateRobot({
      ...params,
      robotId: robot._id
    }) : createRobot(params)
    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Robot ${data.serialNumber} ${robot ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
  }

  const companyChange = (data, fieldOnChange) => {
   // console.log(data)
    if (getValues().company?.value !== data?.value) {
      fieldOnChange(data)
      reset({ ...getValues(), environment: null })
    } else {
      fieldOnChange(data)
    }
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onClosed={() => reset(defaultValues)}
    >
    <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{`${robot ? 'Edit Robot Information' : 'Add Robot'}`}</h1>
      </div>
      <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col md={6} xs={12}>
          <Label className="form-label" for="name">Name</Label>
          <Controller
            name="name"
            control={control}
            rules={{required: true}}
            render={({ field }) => (
              <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
            )}
          />
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='model'>Model</Label>
          <Controller
            control={control}
            name='model'
            rules={{required: true}}
            render={({ field }) => (
              <RobotModelSelect
                className={`react-select ${errors.model ? 'is-invalid' : ''}`}
                classNamePrefix='select'
                id='model'
                isClearable={false}
                onChange={field.onChange}
                options={modelOptions || []}
                value={field.value}
                invalid={!!errors.model && true}
              />
            )}
          />
          {errors.model && <FormFeedback>Please select a valid Model</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='serialNumber'>Serial Number</Label>
          <Controller
            control={control}
            name='serialNumber'
            rules={{required: true}}
            render={({ field }) => (
              <Input {...field} id='serialNumber' value={field.value} invalid={errors.serialNumber && true} />
            )}
          />
          {errors.serialNumber && <FormFeedback>Please enter a valid Serial Number</FormFeedback>}
        </Col>
        <Col md={6} xs={12} >
          <Label className='form-label' for='assemblyDate'>Assembly Date</Label>
          <Controller
            control={control}
            name='assemblyDate'
            rules={{required: true}}
            render={({ field }) => (
              <Flatpickr
                id='assemblyDate'
                className={`form-control ${errors.assemblyDate ? 'is-invalid' : ''}`}
                value={field.value}
                options={{ dateFormat: 'Y-m-d' }}
                invalid={errors.assemblyDate && true}
                {...field}
              />
            )}
          />
          {errors.assemblyDate && <FormFeedback>Please enter a valid assembly Date</FormFeedback>}
        </Col>
        {/* <Col md={6} xs={12} >
          <Label className='form-label' for='robotMode'>Robot Mode</Label>
          <Controller
              rules={{required: true}}
            control={control}
            name="mode"
            render={({ field }) => (
              <RobotModeSelect
                id='robotMode'
                className={`react-select ${errors.mode ? 'is-invalid' : ''}`}
                classNamePrefix='select'
                isClearable={false}
                value={getRobotMode(field.value)}
                invalid={!!errors.mode && true}
                onChange={field.onChange}
              />
            )}
          />
          {errors.mode && <FormFeedback>Please enter a valid Robot Mode</FormFeedback>}
        </Col> */}
        <Col md={6} xs={12} >
          <Label className='form-label' for='company'>Company</Label>
          <Controller
              rules={{required: true, validate: company => company && company.value !== undefined}}
            control={control}
            name="company"
            render={({ field }) => (
              <CompanySelect
                id='company'
                className={`react-select ${errors.company ? 'is-invalid' : ''}`}
                classNamePrefix='select'
                value={field.value}
                invalid={!!errors.company && true}
                onChange={data => companyChange(data, field.onChange)}
              />
            )}
          />
          {errors.company && <FormFeedback>Please select a valid Company</FormFeedback>}
        </Col>
        <Col md={6} xs={12} >
          <Label className='form-label' for='environment'>Environment</Label>
          <Controller
              rules={{required: true}}
            name="environment"
            control={control}
            render={({ field }) => (
                  <EnvironmentSelect
                      id='environment'
                      className='react-select'
                      classNamePrefix='select'
                      companyId={companyWatch?.value}
                      value={field.value}
                      invalid={!!errors.environment && true}
                      onChange={field.onChange}
                  />
              )}
          />
          {errors.environment && <FormFeedback>Please select a valid Environment</FormFeedback>}
        </Col>
        <Col >
          <Label className="form-label">Preferred Charging Station</Label>
          <Controller
            name="preferredChargingStation"
            control={control}
            render={({ field }) => (
              <SelectChargingStation
                {...field}
                className='react-select'
                classNamePrefix='select'
                isClearable={true}
                envId={envWatch?.value}
              />
            )}
          />
        </Col>
        {robot && (<Col >
          <Label className="form-label">Specific Software Update</Label>
          <Controller
            name="softwareUpdate"
            control={control}
            render={({ field }) => (
              <SelectSoftwareUpdate
                {...field}
                className='react-select'
                classNamePrefix='select'
                isClearable={true}
                modelName={robot.modelName}
              />
            )}
          />
        </Col>)}
        {robot?.model?.type === 'cart' &&
        (<Col xs={12}>
          <Label className="form-label" for="apiLevel">API Level</Label>
          <Controller
            name="apiLevel"
            control={control}
            render={({field}) => (
              <Select
                {...field}
                id='apiLevel'
                className='react-select'
                classNamePrefix='select'
                options={ApiLevelOptions}
              />
            )}
          />
        </Col>
        )}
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

export default AddEditRobot
