// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {
    Modal,
    ModalHeader,
    ModalBody,
    Row,
    Col,
    Label,
    Button,
    Input,
    FormFeedback,
    InputGroup, Spinner
} from "reactstrap"
import {useDispatch, useSelector} from "react-redux"
import {useEffect, useState} from "react"
import {getVoice} from "../../robot/store"
import {Controller, useForm} from "react-hook-form"
import {cartWaypointOptions, cartVoiceOptions, WaypointListSelect, WaypointVoiceSelect} from "./index"

import {MdVoiceChat} from "react-icons/md"
import {fetchMaps} from "../../mapview/store"
import DOMPurify from "dompurify"

const behaviourOptions = [
    {
        label: 'Pass Through Without Stopping',
        value: 'noStop'
    },
    {
        label: 'Stop and Wait for a Timer',
        value: 'waitTime'
    },
    {
        label: 'Stop and Wait for User Interaction',
        value: 'waitInteraction'
    }
]

const AddEditWaypoint = ({show, setShow, addWaypoint, waypointData, route}) => {
    const waypoint = waypointData
    const dispatch = useDispatch()
    const store = useSelector(state => state.robots)
    const mapviewStore = useSelector(state => state.mapview)
    
    const [isNoStop, setIsNoStop] = useState(false)

    const waypointOptions = cartWaypointOptions({maps: mapviewStore.maps, routeId: route.map})
    const voiceOptions = cartVoiceOptions()

    // Added to compare text on server and locally
    const remoteWaypointData = store.selectedRobot?.routes.find(r => r._id === route._id)?.waypoints.find(w => w._id === waypointData._id)

    const getDefaultWaypointName = () => {
        if (route.map) {
            return waypoint.waypointName ? waypointOptions?.filter(option => option.label === waypoint.waypointName)[0] : ''
        }

        if (!waypoint.map && mapviewStore.maps.length === 1 && waypoint.waypointName) {
            return ({
                value: waypoint._id || waypoint._localId,
                label: `${mapviewStore.maps[0].name} - ${waypoint.waypointName}`,
                map: waypoint.map
            })
        }

        if (!waypoint.map) return ''

        return waypoint.map.name ? ({
            value: waypoint._id,
            label: `${waypoint.map.name} - ${waypoint.waypointName}`,
            map: waypoint.map._id
        }) : ({
            value: waypoint._id || waypoint._localId,
            label: `${mapviewStore.maps.find(map => map._id === waypoint.map).name} - ${waypoint.waypointName}`,
            map: waypoint.map
        })
    }

    const getDefaultBehaviour = () => {
        if (waypoint.waitBehaviour) return waypoint.waitBehaviour

        if (waypoint.waitTime === 0) return behaviourOptions[0].value

        if (waypoint.waitTime > 0) return behaviourOptions[1].value

        if (!waypoint.waitTime) return behaviourOptions[1].value

        return behaviourOptions[1].value
    }

    const defaultValues = {
        waypointName: getDefaultWaypointName(),
        waitBehaviour: getDefaultBehaviour(),
        waitTime: waypoint.waitTime !== undefined ? waypoint.waitTime > 0 ? waypoint.waitTime : '10' : '10',
        buttonText: waypoint.buttonText || 'Continue',
        messageText: waypoint.messageText || 'Press Continue for the next Waypoint',
        announcementText1: waypoint.announcementText1 !== undefined ? waypoint.announcementText1 : '',
        announcementText2: waypoint.announcementText2 !== undefined ? waypoint.announcementText2 : '',
        voice: waypoint.voice ? voiceOptions.filter(option => option.value === waypoint.voice)[0] : voiceOptions[1]
    }

    const {
        control,
        handleSubmit,
        reset,
        getValues,
        setError,
        watch,
        formState: { errors, isValid }
    } = useForm({defaultValues, mode: 'onChange'})

    useEffect(() => {
        dispatch(fetchMaps(store.selectedRobot?._id))
        setIsNoStop(getDefaultBehaviour() === behaviourOptions[0].value)
    }, [])

    const getWaitTime = ({waitBehaviour, waitTime}) => {
        if (waitBehaviour === behaviourOptions[0].value) return 0

        if (waitBehaviour === behaviourOptions[1].value) return waitTime

        return null
    }

    const onSubmit = async(data) => {
        if (!isValid) return
        
        const params = {
            map: route.map ? route.map : data.waypointName.map,
            waypointName: route.map ? data.waypointName.label : data.waypointName.label.split(' - ')[1],
            waitTime: DOMPurify.sanitize(getWaitTime({waitBehaviour: data.waitBehaviour, waitTime: data.waitTime})),
            waitBehaviour: data.waitBehaviour || undefined,
            buttonText: data.waitBehaviour === behaviourOptions[0].value ? '' : DOMPurify.sanitize(data.buttonText),
            messageText: data.waitBehaviour === behaviourOptions[0].value ? '' : DOMPurify.sanitize(data.messageText),
            announcementText1: data.announcementText1 !== '' ? DOMPurify.sanitize(data.announcementText1) : '',
            announcementText2: data.announcementText2 !== '' ? DOMPurify.sanitize(data.announcementText2) : '',
            voice: data.voice.value,
            ...(!waypoint._id && {_localId: waypoint._localId || `${route._id || route._localId}-waypoint${route.waypoints.length}`}),
            ...(waypoint?._id && {_id: waypoint._id}),

            // Here is adding file if text in input were not change, and we don't need to generate new voice file
            ...(remoteWaypointData?.announcementFile1 && remoteWaypointData?.announcementText1 === data.announcementText1 && {announcementFile1: remoteWaypointData?.announcementFile1}),
            ...(remoteWaypointData?.announcementFile2 && remoteWaypointData?.announcementText2 === data.announcementText2 && {announcementFile2: remoteWaypointData?.announcementFile2})
        }

        addWaypoint(params)
    }

    const getAudioFile = async (num) => {
        const routeId = store.selectedRobot.routes.findIndex(r => r.name === route.name)
        const waypointId = route.waypoints.findIndex(w => w.waypointName === waypoint.waypointName)

        if (!remoteWaypointData || remoteWaypointData[`announcementText${num}`] !== getValues(`announcementText${num}`) || remoteWaypointData.voice !== getValues('voice').value) {
            dispatch(getVoice({
                robotId: store.selectedRobot._id,
                route: `/waypoints/voice?voice=${getValues('voice').value}&text=${getValues(`announcementText${num}`)}`
            }))
            return
        }

        if (remoteWaypointData[`announcementText${num}`] === getValues(`announcementText${num}`)) {
            dispatch(getVoice({
                robotId: store.selectedRobot._id,
                route: `/${routeId}/waypoints/${waypointId}/voice?announcementText${num}=1`
            }))
        }
    }

    const onDiscard = () => {
        setShow(false)
    }

    const onRadioChange = ({field, option}) => {
        setIsNoStop(option.value === behaviourOptions[0].value)
        field.onChange(option.value)
    }

    return (
        <Modal
          backdrop="static"
          keyboard={false}
          isOpen={show}
          toggle={() => setShow(!show)}
          className='modal-dialog-centered modal-lg'
        >
            <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
            <ModalBody className='px-sm-5 mx-50 pb-5'>
                <div className='text-center mb-2'>
                    <h1 className='mb-1'>{`${waypoint.waypointName ? 'Edit Waypoint' : 'Add Waypoint'}`}</h1>
                </div>

                <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
                    <Col md={12} xs={12}>
                        <Label className="form-label" for="waypointName">Select Waypoint</Label>
                        <Controller
                            name="waypointName"
                            control={control}
                            rules={{required: true}}

                            render={({field}) => (
                                <WaypointListSelect
                                    className={`react-select ${errors.waypointName ? 'is-invalid' : ''}`}
                                    classNamePrefix='select'
                                    id='waypointName'
                                    isClearable={false}
                                    onChange={field.onChange}
                                    options={waypointOptions || []}
                                    value={field.value}
                                    invalid={!!errors.waypointName && true}
                                />
                            )}
                        />
                        {errors.waypointName && <FormFeedback>{errors.waypointName.message}</FormFeedback>}
                    </Col>

                    <Col md={12} xs={12} className='d-flex flex-column'>
                        <span className="form-label my-1 font-medium-1 fw-bold">Waypoint Behavior Configuration</span>

                        <Row>
                            <Controller
                              control={control}
                              name='waitBehaviour'
                              render={({field}) => (
                                <>
                                    <Col md={6} xs={12} className="d-flex flex-column">
                                        <span className="form-label">What should the cart do at this waypoint?</span>

                                        {behaviourOptions.map((option, index) => (
                                          <div className='form-check form-check__list' key={index}>
                                              <Input type='radio'
                                                     name='waitBehaviour'
                                                     id={option.value}
                                                     checked={field.value === option.value}
                                                     {...field}
                                                     onChange={() => onRadioChange({field, option})}
                                              />
                                              <Label className='form-check-label' for={option.value}>
                                                  {option.label}
                                              </Label>
                                          </div>
                                        ))}
                                    </Col>

                                    {field.value === behaviourOptions[1].value && (
                                      <Col md={6} xs={12}>
                                          <Label className="form-label" for="waitTime">Wait Time (seconds)</Label>
                                          <Controller
                                            name="waitTime"
                                            control={control}
                                            rules={{min: 1, required: true}}
                                            render={({field}) => (
                                              <Input
                                                {...field}
                                                value={field.value}
                                                type="number"
                                                id="waitTime"
                                                invalid={!!errors.waitTime && true}
                                              />
                                            )}
                                          />
                                          {errors.waitTime && <FormFeedback>Value must be bigger than 0</FormFeedback>}
                                      </Col>
                                    )}
                                </>
                              )}
                            />
                        </Row>
                    </Col>

                    {!isNoStop && (
                      <>
                          <Col md={6} xs={12}>
                              <Label className="form-label" for="messageText">UI Message Text</Label>
                              <Controller
                                name="messageText"
                                control={control}
                                rules={{required: true}}
                                render={({field}) => (
                                  <Input {...field} id='messageText' value={field.value}
                                         invalid={errors.messageText && true}/>
                                )}
                              />
                              {errors.messageText && <FormFeedback>Please enter a UI Message Text</FormFeedback>}
                          </Col>

                          <Col md={6} xs={12}>
                              <Label className="form-label" for="buttonText">UI Button Text</Label>
                              <Controller
                                name="buttonText"
                                control={control}
                                rules={{required: true}}
                                render={({field}) => (
                                  <Input {...field} id='buttonText' value={field.value}
                                         invalid={errors.buttonText && true}/>
                                )}
                              />
                              {errors.buttonText && <FormFeedback>Please enter a UI Button Text</FormFeedback>}
                          </Col>

                          {store.selectedRobot?.company.isAdvancedNavigation && (
                            <>
                                <Col xs={12}>
                                    <Label className="form-label" for="announcementText1">
                                        Voice Announcement when Waypoint is Reached
                                    </Label>

                                    <Controller
                                      name="announcementText1"
                                      control={control}
                                      render={({field}) => (
                                        <InputGroup>
                                            <Input  {...field} id='announcementText1' value={field.value}
                                                    invalid={errors.announcementText1 && true}/>
                                            {getValues('announcementText1') && (
                                              <Button className="p-1 py-0" color="primary" onClick={() => getAudioFile(1)}>
                                                  <MdVoiceChat className='cursor-pointer'
                                                               title="Preview Voice Announcement" size={23}/>
                                              </Button>
                                            )}
                                        </InputGroup>
                                      )}
                                    />
                                </Col>

                                <Col xs={12}>
                                    <Label className="form-label" for="announcementText2">
                                        Voice Announcement when Departing for Next Waypoint
                                    </Label>

                                    <Controller
                                      name="announcementText2"
                                      control={control}
                                      render={({field}) => (

                                        <InputGroup>
                                            <Input  {...field} id='announcementText2' value={field.value}
                                                    invalid={errors.announcementText2 && true}/>
                                            {getValues('announcementText2') && (
                                              <Button className="p-1 py-0" color="primary" onClick={() => getAudioFile(2)}>
                                                  <MdVoiceChat className='cursor-pointer'
                                                               title="Preview Voice Announcement" size={23}/>
                                              </Button>
                                            )}
                                        </InputGroup>
                                      )}
                                    />
                                </Col>

                                <Col md={6} xs={12}>
                                    <Label className="form-label" for="voice">Voice to Use</Label>

                                    <Controller
                                      name="voice"
                                      control={control}
                                      render={({field}) => (
                                        <WaypointVoiceSelect
                                          className={`react-select ${errors.voice ? 'is-invalid' : ''}`}
                                          classNamePrefix='select'
                                          id='voice'
                                          isClearable={false}
                                          onChange={field.onChange}
                                          options={voiceOptions || []}
                                          value={field.value}
                                        />
                                      )}
                                    />
                                </Col>
                            </>
                          )}
                      </>
                    )}

                    <Col xs={12} className='text-center mt-2 pt-50'>
                        <Button disabled={store.editCreateLoading} type='submit' className='me-1' color='primary'>
                            {store.editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
                        </Button>
                        <Button type='reset' color='secondary' outline onClick={onDiscard}>
                            Discard
                        </Button>
                    </Col>
                </Row>
            </ModalBody>
        </Modal>

    )
}

export default AddEditWaypoint
