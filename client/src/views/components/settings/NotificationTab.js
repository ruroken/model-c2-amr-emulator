// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect, useMemo, useState } from "react"
import { Button, Col, Input, Label, Row, Spinner } from "reactstrap"
import { useForm, Controller } from "react-hook-form"
import { useDispatch, useSelector } from "react-redux"
import { Bounce, toast } from "react-toastify"

import { RobotSelect } from "../index"
import User from "../../../services/User"
import { handleLogin } from "@store/authentication"


const eventTypes = [
  'Charging Events',
  'Task Assignments',
  'Task Completions',
  'Task Exceptions',
  'Robot Exceptions',
  'Robot Daily Status Reports'
]

const NotificationSettingsTab = ({ setShow }) => {
  const { userData } = useSelector(state => state.auth)
  const dispatch = useDispatch()
  const [updateLoading, setUpdateLoading] = useState(false)

  const defaultValues = useMemo(() => ({
    robotEvent: userData?.settings?.notification.robotEvent,
    robots: userData?.settings?.notification.robots.map(r => ({ value: r._id, label: r.serialNumber })) || [],
    eventTypes: userData?.settings?.notification.eventTypes || []
  }), [userData])

  const {
    control,
    watch,
    reset,
    setValue,
    handleSubmit
  } = useForm({ defaultValues, mode: 'onSubmit' })

  const robotEvent = watch('robotEvent')
  const eventTypesWatch = watch('eventTypes')

  const handleEventTypeChange = (value) => {
    const newArray = eventTypesWatch?.includes(value) ? eventTypesWatch.filter(el => el !== value) : [...eventTypesWatch, value]
    setValue('eventTypes', newArray)
  }

  const onSubmit = async (data) => {
    setUpdateLoading(true)
    try {
      const params = {
        eventTypes: data.eventTypes,
        robotEvent,
        ...robotEvent === 'specific' ? {robots: data.robots.map(r => r.value)} : {}
      }

      const res = await new User(userData._id).setNotificationSettings(params)
      console.log('res', res)
      await dispatch(handleLogin(res.data))
      setShow(false)
      toast.success('Settings updated', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    } catch (err) {
      toast.error(err || 'Error', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
    } finally {
      setUpdateLoading(false)
    }
  }

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues])

  return (
    <>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>Notification Settings</h1>
      </div>
      <Row tag="form" className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col xs={12}>
          <h4>Subscribe to Notification Events</h4>
          <Col className="form-check pb-1">
            <Controller
              name="robotEvent"
              control={control}
              render={({ field }) => (
                <Input {...field} onChange={() => field.onChange('all')} id="allRobot" type="radio" value="all" checked={robotEvent === 'all'}/>
              )}
            />
            <Label className="form-check-label text-nowrap" for="allRobot">All Robots</Label>
          </Col>
          <Col className="form-check">
            <Controller
              name="robotEvent"Robot
              control={control}
              render={({ field }) => (
                <Input {...field} id="specificRobot" type="radio" value="specific" checked={robotEvent === 'specific'}/>
              )}
            />
            <Label className="form-check-label" for="specificRobot">Specific Robot</Label>
          </Col>
        </Col>
        {robotEvent === 'specific' && (
          <Col xs={12}>
            <Label className="form-label" for="robots">Robots</Label>
            <Controller
              id="robots"
              name="robots"
              control={control}
              render={({ field }) => (
                <RobotSelect {...field} isUserPermission={userData.role === 'user'} companyId={userData.role === 'user' && userData.company?._id} isMulti={true} />
              )}
            />
          </Col>
        )}
        <Col xs={12} className="mt-2">
          <h4>Event Types:</h4>
          <div className="d-flex flex-wrap">
            {eventTypes.map((eventType, i) => (
              <Col xs={4} key={i + eventType} className="form-check pb-1">
                <Controller
                  name="eventTypes"
                  control={control}
                  defaultValue={eventType}
                  render={({ field }) => (
                    <Input
                      {...field}
                      name="eventTypes"
                      onChange={() => handleEventTypeChange(eventType)}
                      type="checkbox"
                      id={eventType}
                      value={eventType}
                      checked={eventTypesWatch.includes(eventType)}
                    />
                  )}
                />
                <Label className="form-check-label text-nowrap" for={eventType}>{eventType}</Label>
              </Col>
            ))}
          </div>
        </Col>

        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button type='submit' className='me-1' color='primary' disabled={updateLoading}>
            {updateLoading ? <Spinner size="sm"/> : 'Submit'}
          </Button>
          <Button type='reset' color='secondary' outline onClick={() => setShow(false)}>
            Discard
          </Button>
        </Col>
      </Row>
    </>
  )
}

export default NotificationSettingsTab
