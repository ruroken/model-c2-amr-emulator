// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useState} from "react"
import {
  Button,
  Col,
  Label,
  Row,
  Spinner
} from "reactstrap"
import { useForm, Controller } from "react-hook-form"
import { useDispatch, useSelector } from "react-redux"
import { Bounce, toast } from "react-toastify"
import Select from "react-select"

import { handleLogin } from "@store/authentication"
import User from "../../../services/User"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import SystemSettings from "../../../services/SystemSettings"


const defaultValues = {
  dateFormat: '',
  timeFormat: '',
  numberFormat: '',
  measurement: ''
}

export const GeneralSettingsTab = ({setShow}) => {
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)
  const [optionsLoading, setOptionsLoading] = useState(false)
  const [options, setOptions] = useState({})
  const { userData } = useSelector(state => state.auth)
  const dispatch = useDispatch()

  const {
    control,
    handleSubmit,
    reset,
    formState: {isDirty}
  } = useForm({defaultValues})

  const getSettings = async () => {
    setSettingsLoading(true)
    try {
      if (userData) {
        const res = await new User(userData._id).getSettings()
        reset(res.data)
      }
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

  const onOpened = () => {
    Promise.all([getSettings(), getOptions()])
  }

  const onSubmit = async (data) => {
    setUpdateLoading(true)
    try {
      const params = {
        dateFormat: data.dateFormat?.value,
        timeFormat: data.timeFormat?.value,
        numberFormat: data.numberFormat?.value,
        measurement: data.measurement?.value
      }
      const res = await new User(userData._id).setSettings(params)
      dispatch(handleLogin(res.data))

      toast.success('Settings updated', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    } catch (err) {
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    } finally {
      setUpdateLoading(false)
      setShow(false)
    }
  }

  useEffect(() => {
    if (userData) {
      onOpened()
    }
  }, [])

  return (
    <>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>General Settings</h1>
      </div>
      {settingsLoading ? <LoadingSpinner/> : (
        <Row tag="form" onSubmit={handleSubmit(onSubmit)} className='gy-1 pt-75' >
          <Col xs={6}>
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

          <Col xs={6}>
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

          <Col xs={6}>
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

          <Col xs={6}>
            <Label for="measurement" className="form-label">Measurement Units</Label>
            <Controller
              name="measurement"
              control={control}
              rules={{required: true}}
              render={({field}) => (
                <Select
                  {...field}
                  classNamePrefix='select'
                  isLoading={optionsLoading}
                  options={options.measurement}
                />
              )}
            />
          </Col>
          <Col xs={12} className='text-center mt-2 pt-50'>
            <Button className="me-1" type="submit" color="primary" disabled={!isDirty}>
              { updateLoading ? <Spinner size="sm" /> : 'Submit' }
            </Button>
            <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>
              Discard
            </Button>
          </Col>
        </Row>
      )}
    </>
  )
}

export default GeneralSettingsTab
