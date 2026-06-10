// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import React, {useEffect, useRef, useState} from "react"
import {useDispatch, useSelector} from "react-redux"
import {updateZones} from "../store"
import Select from "react-select"
import InputMask from 'react-input-mask'
import {
  Button,
  Input,
  Label,
  FormGroup, Card, CardBody, CardTitle, Col, Row, Dropdown, DropdownToggle, DropdownMenu, DropdownItem
} from 'reactstrap'
import {MdOutlineZoomOutMap } from "react-icons/md"
import {FiZoomIn,  FiZoomOut} from "react-icons/fi"

import MapCanvas from '../MapCanvas'
import InfoAlert from "../components/InfoAlert"
import SaveChangesAlert from "../components/SaveChangesAlert"

import {degreesToRadians, getBlobUrl, radiansToDegrees} from "../utils"
import {
  canvasObjectType,
  trackedObjectTypes,
  newZoneType,
  convertCoordsMode,
  speedZoneOptions,
  soundZoneOptions, lightZoneOptions,
  zoneColor, elevatorZoneOptions, advancedZoneTypes, simpleDrawZoneTypes
} from "../constants.js"

// ** Styles
import '@styles/base/pages/app-invoice.scss'

let map = null
let zoom = 1
const alerts = [
  {
    id: 0,
    heading: 'Old version of zones on this map detected',
    text: ['Due to update we\'re updated the way you can interact with zones. Zones you created in old version of map are not editable anymore.', 'If you need to edit old zone, you should delete it and create a new one']
  },
  {
    id: 1,
    heading: 'How to interact with map',
    text: ["To start editing use 'Edit map' switch.", "To add new zone click on <b>Add zone</b> button in right sidebar and select zone type.", 'To select zone on map just click on it', "To delete selected zone click on <b>Delete</b> button near the <b>Add zone</b> button", "If the zone requires additional parameters, the input field will appear under the <b>Add zone</b> button after selecting the type of the new zone.", "To save changes use the <b>Save</b> button. The button will appear next to the map editing mode switch"]
  }
]

const MapTab = ({tab, mapId, isLoading, withRobot}) => {
  const dispatch = useDispatch()
  const { userData: { settings } } = useSelector(state => state.auth)

  const mapRef = useRef(null)
  const [editStatus, setEditStatus] = useState(false)
  const [isShowPins, setIsShowPins] = useState(true)
  const [isZoneChanged, setIsZoneChanged] = useState(false)
  const [isZoneSelected, setIsZoneSelected] = useState(false)
  const [localZoom, setLocalZoom] = useState(zoom)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [showInfoAlertModal, setShowInfoAlertModal] = useState(false)
  const [showSaveChangesAlertModal, setShowSaveChangesAlertModal] = useState(false)
  const [isOldZonesPresent, setIsOldZonesPresent] = useState(false)
  const [selectedZoneType, setSelectedZoneType] = useState(newZoneType[0])
  const [alertModalList, setAlertModalList] = useState(alerts)

  const [currentWaitVal, setCurrentWaitVal] = useState(0)
  const [currentSlopeVal, setCurrentSlopeVal] = useState(0)
  const [currentSpeedVal, setCurrentSpeedVal] = useState(speedZoneOptions[2])
  const [currentSoundLightVal, setCurrentSoundLightVal] = useState({sound: soundZoneOptions[0], light: lightZoneOptions[0]})
  const [currentElevatorModelVal, setCurrentElevatorModelVal] = useState(elevatorZoneOptions[0])
  const [currentElevatorApiVal, setCurrentElevatorApiVal] = useState('')
  const [currentElevatorAuthVal, setCurrentElevatorAuthVal] = useState('')
  const [currentAutoDoorSSIDVal, setCurrentAutoDoorSSIDVal] = useState('')
  const [mapDimensions, setMapDimensions] = useState({})

  const getMapDimensions = () => {
    const imperialSysCoeff = 3.28
    const resolution = tab?.currentObject?.mapDescr.resolution
    const widthInMeters = tab?.currentObject?.mapDescr.height * tab?.currentObject?.mapDescr.resolution
    const heightInMeters = tab?.currentObject?.mapDescr.width * tab?.currentObject?.mapDescr.resolution

     switch (settings.measurement) {
      case 'Imperial':
        setMapDimensions({
          width: (widthInMeters * imperialSysCoeff).toFixed(1),
          height: (heightInMeters * imperialSysCoeff).toFixed(1),
          resolution: (resolution * imperialSysCoeff).toFixed(3),
          units: 'feet'
        })
         break

      default:
        setMapDimensions({
          width: (widthInMeters).toFixed(1),
          height: (heightInMeters).toFixed(1),
          resolution: (resolution).toFixed(3),
          units: 'meters'
        })
    }
  }

  const onZoneSelected = (state) => {
    setIsZoneSelected(state)

    if (map.selectedZoneId) {
      const selectedZone = map.zones.find((zone) => zone._id === map.selectedZoneId)
      const selectedZoneType = selectedZone?.type
      const newSelectValue = newZoneType.find(type => type.value === selectedZoneType)
      setSelectedZoneType(newSelectValue || {value: canvasObjectType.KEEP_OUT, label: 'No Go zone'})

      if (!selectedZone?.options?.waitTime) {
        setCurrentWaitVal(0)
      }

      if (!selectedZone?.options?.slopeAngle) {
        setCurrentSlopeVal(0)
      }

      if (!selectedZone?.options?.speed) {
        setCurrentSpeedVal(speedZoneOptions[2])
      }

      if (!selectedZone?.options?.sound) {
        setCurrentSoundLightVal({...currentSoundLightVal, sound: soundZoneOptions[0]})
      }

      if (!selectedZone?.options?.light) {
        setCurrentSoundLightVal({...currentSoundLightVal, light: lightZoneOptions[0]})
      }

      if (!selectedZone?.options?.elevatorModel) {
        setCurrentElevatorModelVal(elevatorZoneOptions[0])
      }

      if (!selectedZone?.options?.elevatorApi) {
        setCurrentElevatorApiVal('')
      }

      if (!selectedZone?.options?.elevatorAuth) {
        setCurrentElevatorAuthVal('')
      }

      if (!selectedZone?.options?.autoDoorSSID) {
        setCurrentAutoDoorSSIDVal('')
      }

      if (selectedZone && selectedZoneType === canvasObjectType.WAIT && selectedZone?.options?.waitTime) {
        setCurrentWaitVal(selectedZone?.options?.waitTime || 0)
      }

      if (selectedZone && selectedZoneType === canvasObjectType.SLOPE && selectedZone?.options?.slopeAngle) {
        setCurrentSlopeVal(selectedZone?.options?.slopeAngle ? Math.round(radiansToDegrees(selectedZone?.options?.slopeAngle)) : 0)
      }

      if (selectedZone && selectedZoneType === canvasObjectType.SPEED && selectedZone?.options?.speed) {
        setCurrentSpeedVal(speedZoneOptions.find(mode => mode.value === selectedZone?.options?.speed))
      }

      if (selectedZone && selectedZoneType === canvasObjectType.SOUND_LIGHT && selectedZone?.options?.sound) {
        setCurrentSoundLightVal({...currentSoundLightVal, sound: soundZoneOptions.find(mode => mode.value === selectedZone?.options?.sound)})
      }
      if (selectedZone && selectedZoneType === canvasObjectType.SOUND_LIGHT && selectedZone?.options?.light) {
        setCurrentSoundLightVal({...currentSoundLightVal, light: lightZoneOptions.find(mode => mode.value === selectedZone?.options?.light)})
      }

      if (selectedZone && selectedZoneType === canvasObjectType.ELEVATOR && selectedZone?.options?.elevatorModel) {
        setCurrentElevatorModelVal(elevatorZoneOptions.find(model => model.value === selectedZone?.options?.elevatorModel))
      }

      if (selectedZone && selectedZoneType === canvasObjectType.ELEVATOR && selectedZone?.options?.elevatorApi) {
        setCurrentElevatorApiVal(selectedZone?.options?.elevatorApi || '')
      }

      if (selectedZone && selectedZoneType === canvasObjectType.ELEVATOR && selectedZone?.options?.elevatorAuth) {
        setCurrentElevatorAuthVal(selectedZone?.options?.elevatorAuth || '')
      }

      if (selectedZone && selectedZoneType === canvasObjectType.AUTO_DOOR && selectedZone?.options?.autoDoorSSID) {
        setCurrentAutoDoorSSIDVal(selectedZone?.options?.autoDoorSSID || '')
      }
    }
  }

  useEffect(() => {
    const localPins = withRobot ? [
        ...tab?.currentObject?.waypoints,
        {
          type: 'robot',
          text: tab?.currentObject?.name,
          x: tab?.currentObject?.status?.pose?.position?.x || 0,
          y: tab?.currentObject?.status?.pose?.position?.y || 0,
          angle: tab?.currentObject?.status?.pose?.angle || 0
        }
      ] : tab?.currentObject?.waypoints

    zoom = 1
    setLocalZoom(zoom)

    if (tab?.image && !map) {
      map = new MapCanvas({
        selector: '.map-canvas',
        width: mapRef.current.getBoundingClientRect().width,
        height: mapRef.current.getBoundingClientRect().height,
        mapImage: getBlobUrl(tab?.image?.data),
        zoom,
        pins: localPins,
        mapDescr: tab?.currentObject?.mapDescr || {},
        zones: tab?.currentObject?.zones || [],
        onZoneChange: (state) => setIsZoneChanged(state),
        onZoneSelected: (state) => onZoneSelected(state)
      })
    }

    if (JSON.parse(localStorage.getItem(`${mapId}-old-disable`)) !== true) {
      setIsOldZonesPresent(tab?.currentObject?.zones.filter(zone => zone.type === canvasObjectType.KEEP_OUT).length > 0)
    }

    getMapDimensions()

    return () => (map = null)
  }, [isLoading, tab.currentObject?._id])

  const addZone = (zoneType) => {
    map.addNewShape(zoneType)

    if (zoneType === canvasObjectType.WAIT) {
      map.setCurrentZoneOptions = {
        waitTime: 0
      }
    }

    if (zoneType === canvasObjectType.SLOPE) {
      map.setCurrentZoneOptions = {
        slopeAngle: 0
      }
    }
    if (zoneType === canvasObjectType.SPEED) {
      map.setCurrentZoneOptions = {
        speed: speedZoneOptions[2].value
      }
    }
    if (zoneType === canvasObjectType.SOUND_LIGHT) {
      map.setCurrentZoneOptions = {
        sound: soundZoneOptions[0].value,
        light: lightZoneOptions[0].value
      }
    }

    if (zoneType === canvasObjectType.ELEVATOR) {
      map.setCurrentZoneOptions = {
        elevatorModel: elevatorZoneOptions[0].value,
        elevatorApi: '',
        elevatorAuth: ''
      }
    }

    if (zoneType === canvasObjectType.AUTO_DOOR) {
      map.setCurrentZoneOptions = {
        autoDoorSSID: ''
      }
    }
  }

  const saveZones = async () => {
    const filteredZones = map.formatZones({zones: map.zones, mode: convertCoordsMode.PIXELS_TO_METERS}).map((zone, index) => {
      if (zone.type === canvasObjectType.KEEP_OUT) {
        return zone
      }

      if (zone._id.startsWith('uuid-')) {
        return ({
          type: zone.type,
          coords: zone.coords,
          options: {...zone.options} || {}
        })
      }

      if (trackedObjectTypes.includes(zone.type) && !zone._id.startsWith('uuid-')) {
        if (zone.type === canvasObjectType.WAIT && !zone.options?.waitTime) {
          zone.options = {waitTime: 0}
        }
        if (zone.type === canvasObjectType.SLOPE && !zone.options?.slopeAngle) {
          zone.options = {slopeAngle: 0}
        }

        if (zone.type === canvasObjectType.SPEED && !zone.options?.speed) {
          zone.options = {speed: speedZoneOptions[2].value}
        }

        if (zone.type === canvasObjectType.SOUND_LIGHT && !zone.options?.sound) {
          zone.options = {...zone.options, sound: soundZoneOptions[0].value}
        }

        if (zone.type === canvasObjectType.SOUND_LIGHT && !zone.options?.light) {
          zone.options = {...zone.options, light: lightZoneOptions[0].value}
        }


        if (zone.type === canvasObjectType.ELEVATOR && !zone.options?.elevatorModel) {
          zone.options = {...zone.options, elevatorModel: elevatorZoneOptions[0].value}
        }

        if (zone.type === canvasObjectType.ELEVATOR && !zone.options?.elevatorApi) {
          zone.options = {...zone.options, elevatorApi: ''}
        }

        if (zone.type === canvasObjectType.ELEVATOR && !zone.options?.elevatorAuth) {
          zone.options = {...zone.options, elevatorAuth: ''}
        }

        if (zone.type === canvasObjectType.AUTO_DOOR && !zone.options?.autoDoorSSID) {
          zone.options = {...zone.options, autoDoorSSID: ''}
        }

        const zoneIdInStore = tab?.currentObject?.zones.find(storeZone => storeZone._id === zone._id)

        return ({
          ...zoneIdInStore,
          type: zone.type || zoneIdInStore.type,
          coords: zone.coords,
          options: {...zoneIdInStore.options, ...zone.options} || {}
        })
      }
    })

    // console.log('sourced zones', tab?.currentObject?.zones)
    // console.log('filteredZones', filteredZones)
    await dispatch(updateZones({
      zones: filteredZones,
      robotId: tab?.currentObject?.robot,
      mapId
    }))
  }

  const deleteZone = async () => {
    // Deleting locally created shape. Filter zones without selected shape and rerender
    const filteredZones = map.zones.filter((zone) => zone._id !== map.selectedZoneId)
    map.updateZones(filteredZones)
    setIsZoneChanged(true)
  }

  const handleWindowResize = () => {
    if (mapRef.current && map) {
      map.setCanvasSizes({
        width: mapRef.current.getBoundingClientRect().width,
        height: mapRef.current.getBoundingClientRect().height
      })
      map.updateMap()
    }
  }

  const handleWindowKeyupPressed = (e) => {
    const selectedZone = map.zones.find((zone) => zone._id === map.selectedZoneId)

    if ([46].includes(e.which) && selectedZone) {
      deleteZone()
    }
  }

  useEffect(() => {
    window.addEventListener('resize', handleWindowResize)
    window.addEventListener('keyup', handleWindowKeyupPressed)

    return () => {
      window.removeEventListener('resize', handleWindowResize)
      window.removeEventListener('keyup', handleWindowKeyupPressed)
    }
  }, [])

  const onShowHidePins = () => {
    map.setIsShowPins = !isShowPins
    setIsShowPins(!isShowPins)
  }

  const onEditModeSwitch = () => {
      setIsOldZonesPresent(JSON.parse(localStorage.getItem(`${mapId}-old-disable`)) !== true)
    const disableInstructionsAlert = JSON.parse(localStorage.getItem(`${mapId}-instructions-disable`))

    if (!editStatus) {
      if (disableInstructionsAlert === true && !isOldZonesPresent) {
        setAlertModalList([])
        setShowInfoAlertModal(false)
      }
      if (disableInstructionsAlert === true && isOldZonesPresent) {
        setAlertModalList([alerts[0]])
        setShowInfoAlertModal(true)
      }

      if (disableInstructionsAlert !== true && !isOldZonesPresent) {
        setAlertModalList([alerts[1]])
        setShowInfoAlertModal(true)
      }

      if (disableInstructionsAlert !== true && isOldZonesPresent) {
        setAlertModalList(alerts)
        setShowInfoAlertModal(true)
      }
    }

    if (editStatus && isZoneChanged) {
      setShowSaveChangesAlertModal(true)
    }

    map.setIsEditable = !editStatus
    setEditStatus(!editStatus)
  }

  const zoomIn = (e) => {
    e.preventDefault()
    e.stopPropagation()

    zoom = zoom + 0.2
    if (zoom > 5) zoom =  5

    setLocalZoom(zoom)
    map.setZoom = zoom
  }

  const zoomOut = (e) => {
    e.preventDefault()
    e.stopPropagation()

    zoom = zoom - 0.2
    if (zoom < 1) zoom = 1

    setLocalZoom(zoom)
    map.setZoom = zoom
  }

  const zoomReset = (e) => {
    e.preventDefault()
    e.stopPropagation()

    zoom = 1

    setLocalZoom(zoom)
    map.setZoom = zoom
  }

  const onWaitTimeChange = (e) => {
    setCurrentWaitVal(e.target.value)

    map.setCurrentZoneOptions = {
      waitTime: e.target.value
    }
  }

  const onSlopeAngleChange = (e) => {
    setCurrentSlopeVal(e.target.value)
    const angle = degreesToRadians(e.target.value)

    map.setCurrentZoneOptions = {
      slopeAngle: angle
    }
  }

  const onSpeedChange = (e) => {
    setCurrentSpeedVal(e)

    map.setCurrentZoneOptions = {
      speed: e.value
    }
  }

  const onSoundLightChange = (e) => {
    setCurrentSoundLightVal({...currentSoundLightVal, [e.id]: e.value})

    map.setCurrentZoneOptions = {...currentSoundLightVal, [e.id]: e.value}
  }

  const onElevatorModelChange = (e) => {
    setCurrentElevatorModelVal(e)

    map.setCurrentZoneOptions = {
      elevatorModel: e.value
    }
  }

  const onElevatorApiChange = (e) => {
    const value = e.target.value.split('.').filter((part, index) => index < 4).join('.')

    setCurrentElevatorApiVal(value)
    map.setCurrentZoneOptions = {elevatorApi: value}
  }

  const onElevatorAuthChange = (e) => {
    setCurrentElevatorAuthVal(e.target.value)

    map.setCurrentZoneOptions = {
      elevatorAuth: e.target.value
    }
  }

  const onAutoDoorSSIDChange = (e) => {
    setCurrentAutoDoorSSIDVal(e.target.value)

    map.setCurrentZoneOptions = {
      autoDoorSSID: e.target.value
    }
  }

  const disableModalShow = (activeIndex) => {
    localStorage.setItem(`${mapId}-${isOldZonesPresent ? activeIndex === 0 ? 'old' : 'instructions' : 'instructions'}-disable`, "true")
  }

  const toggle = () => setDropdownOpen((prevState) => !prevState)

  return (
    <div className="d-flex justify-content-between w-100 gap-1">
      <Col md={9} xs={12}>
        <Card className="d-flex flex-grow-1">
          <CardBody>
        <div className="d-flex gap-2 align-items-center mb-1">
          <div className="d-flex gap-2 align-items-center justify-content-between flex-grow-1">
            <div className="d-flex gap-2 align-items-center">
              <FormGroup switch>
                <Label check>Edit zones</Label>

                <Input
                  type="switch"
                  className="cursor-pointer"
                  checked={editStatus}
                  onChange={onEditModeSwitch}
                />
              </FormGroup>

              <FormGroup noMargin className="d-flex align-items-center">
                <Input className="m-0 map-checkbox-mr-1" id="is-show-pins" type='checkbox' checked={isShowPins} onChange={onShowHidePins}/>
                <Label check for="is-show-pins">Show pins</Label>
              </FormGroup>

              {isZoneChanged && editStatus && (
              <Button size='md' color='primary' onClick={saveZones}>
                Save
              </Button>
              )}
            </div>

            <div className="d-flex align-items-center">
              <Col><Row>
              <span className='mr-1'>Area: {mapDimensions.width} x {mapDimensions.height} {mapDimensions.units}</span>
              </Row><Row>
              <span className='mr-1'>Resolution: {mapDimensions.resolution} {mapDimensions.units}</span>
              </Row></Col>
              <Button className='map-control' size='sm' color='primary' onClick={zoomIn}>
                <FiZoomIn size={23} title="Zoom in"/>
              </Button>
              <Button className='map-control' size='sm' color='primary' onClick={zoomOut}>
                <FiZoomOut size={23} title="Zoom out"/>
              </Button>
              <Button className='map-control' size='sm' color='primary' onClick={zoomReset} disabled={localZoom <= 1}>
                <MdOutlineZoomOutMap size={25} title="Reset map size"/>
              </Button>
            </div>
          </div>
        </div>

        <div
          ref={mapRef}
          style={{
            position: 'relative',
            width: '100%',
            height: "65.4vh"
          }}
        >

          <div className="map-canvas" style={{ background: '#cdcdcd' }}>
            <canvas id="canvas"/>
          </div>
        </div>

          </CardBody>
        </Card>
      </Col>


        <Col md={3} xs={12}>
          <Card className="mb-1">
            <CardBody className="d-flex flex-column justify-content-center gap-2">
              <div className="d-flex align-items-center gap-1 justify-content-between">
                <Dropdown className="w-100" isOpen={dropdownOpen} toggle={toggle} disabled={!editStatus}>
                  <DropdownToggle className="w-100" color="primary" caret disabled={!editStatus}>
                    Add zone
                  </DropdownToggle>
                  <DropdownMenu>
                    {newZoneType.map((zone, index) => {
                      if (!tab.currentObject?.company.isAdvancedNavigation && advancedZoneTypes.includes(zone.value)) {
                        return
                      }

                      if (parseInt(tab.currentObject?.status.software_version.split('.')[0]) < 3 && zone.value !== canvasObjectType.KEEP_OUT_V2) return

                      return (
                        <DropdownItem
                          key={index}
                          className="w-100"
                          onClick={() => {
                            addZone(zone.value)
                          }}
                        >
                          <div className="d-flex align-items-center gap-1 map-legend">
                            <div className="map-legend__item"
                                 style={{
                                   border: `1px solid rgba(${zoneColor[zone.value]}, 1)`,
                                   background: `rgba(${zoneColor[zone.value]}, 0.3)`
                                 }}>

                              {zone.value === canvasObjectType.DIRECTIONAL && (
                                <span className="map-legend__arrow">↑</span>
                              )}

                              {zone.value === canvasObjectType.SLOPE && (
                                <span className="map-legend__arrow map-legend__arrow--slope">↑</span>
                              )}

                              {zone.value === canvasObjectType.TRAFFIC && (
                                <>
                                  <span className="map-legend__arrow">↓</span>
                                  <span className="map-legend__divider">|</span>
                                  <span className="map-legend__arrow">↑</span>
                                </>
                              )}
                            </div>

                            <span>{zone.label}</span>
                          </div>
                        </DropdownItem>
                      )
                    })}
                  </DropdownMenu>
                </Dropdown>

                {isZoneSelected && editStatus && (
                  <Button
                    size='md'
                    color="danger"
                    outline
                    onClick={deleteZone}
                  >
                    Delete
                  </Button>
                )}
              </div>

              {editStatus && isZoneSelected && selectedZoneType?.value === canvasObjectType.ELEVATOR && (
                <div className="d-flex flex-column gap-1">
                  <div>
                    <Label className='form-check-label' for='elevatorModel'>
                      Model Name
                    </Label>

                    <Select
                      id='elevatorModel'
                      className='react-select w-100'
                      classNamePrefix='select'
                      maxMenuHeight={220}
                      value={currentElevatorModelVal}
                      options={elevatorZoneOptions}
                      onChange={onElevatorModelChange}
                    />
                  </div>

                  <div>
                    <Label className='form-check-label' for='elevatorApi'>
                      API Address
                    </Label>

                    <InputMask
                      id='elevatorApi'
                      className="form-control"
                      mask="299.299.999900"
                      formatChars={{
                        2: '[0-2\.]',
                        9: '[0-9\.]',
                        0: '[0-9]'
                      }}
                      maskChar=""
                      value={currentElevatorApiVal} onChange={onElevatorApiChange}
                    />
                  </div>

                  <div>
                    <Label className='form-check-label' for='elevatorAuth'>
                      Auth Key
                    </Label>
                    <Input type='text' id='elevatorAuth' value={currentElevatorAuthVal} onChange={onElevatorAuthChange}/>
                  </div>
                </div>
              )}

              {editStatus && isZoneSelected && selectedZoneType?.value === canvasObjectType.WAIT && (
                <div>
                  <Label className='form-check-label' for='waitTime'>
                    Wait time (sec)
                  </Label>
                  <Input type='number' id='waitTime' value={currentWaitVal} onChange={onWaitTimeChange}/>
                </div>
              )}

              {editStatus && isZoneSelected && selectedZoneType?.value === canvasObjectType.SLOPE && (
                <div>
                  <Label className='form-check-label' for='slopeAngle'>
                    Slope angle (deg)
                  </Label>
                  <Input type='number' id='slopeAngle' value={currentSlopeVal} onChange={onSlopeAngleChange}/>
                </div>
              )}

              {editStatus && isZoneSelected && selectedZoneType.value === canvasObjectType.SPEED && (
                <div>
                  <Label className='form-check-label' for='speed'>
                    Speed
                  </Label>

                  <Select
                    id='speed'
                    className='react-select w-100'
                    classNamePrefix='select'
                    maxMenuHeight={220}
                    value={currentSpeedVal}
                    options={speedZoneOptions}
                    onChange={onSpeedChange}
                  />
                </div>
              )}

              {editStatus && isZoneSelected && selectedZoneType.value === canvasObjectType.SOUND_LIGHT && (
                <div className="d-flex flex-column gap-1">
                <div>
                  <Label className='form-check-label' for='sound'>
                    Sound
                  </Label>
                  <Select
                    id='sound'
                    className='react-select w-100'
                    classNamePrefix='select'
                    maxMenuHeight={220}
                    value={currentSoundLightVal.sound}
                    options={soundZoneOptions}
                    onChange={(e) => onSoundLightChange({id: 'sound', value: e})}
                  />
                </div>
                <div>
                  {/* <Label className='form-check-label' for='light'>
                    Light
                  </Label>
                  <Select
                    id='light'
                    className='react-select w-100'
                    classNamePrefix='select'
                    maxMenuHeight={220}
                    value={currentSoundLightVal.light}
                    options={lightZoneOptions}
                    onChange={(e) => onSoundLightChange({id: 'light', value: e})}
                  /> */}
                </div>
                </div>
              )}

              {editStatus && isZoneSelected && selectedZoneType?.value === canvasObjectType.AUTO_DOOR && (
                <div>
                  <Label className='form-check-label' for='autoDoorSSID'>
                    Door SSID
                  </Label>
                  <Input type='text' id='autoDoorSSID' value={currentAutoDoorSSIDVal} onChange={onAutoDoorSSIDChange}/>
                </div>
              )}
            </CardBody>
          </Card>

          <Card className="mb-0">
            <CardBody>
              <CardTitle tag='h4'>Zone color description</CardTitle>

              {newZoneType.map((zone, index) => {
                return (
                  <div key={index} className="d-flex align-items-center gap-1 mb-1 map-legend">
                    <div className="map-legend__item"
                         style={{
                           border: `1px solid rgba(${zoneColor[zone.value]}, 1)`,
                           background: `rgba(${zoneColor[zone.value]}, 0.3)`
                         }}>

                      {zone.value === canvasObjectType.DIRECTIONAL && (
                        <span className="map-legend__arrow">↑</span>
                      )}

                      {zone.value === canvasObjectType.SLOPE && (
                        <span className="map-legend__arrow map-legend__arrow--slope">↑</span>
                      )}

                      {zone.value === canvasObjectType.TRAFFIC && (
                        <>
                          <span className="map-legend__arrow">↓</span>
                          <span className="map-legend__divider">|</span>
                          <span className="map-legend__arrow">↑</span>
                        </>
                      )}
                    </div>

                    <span>{zone.label}</span>
                  </div>
                )
              })}
            </CardBody>
          </Card>
        </Col>

      <InfoAlert
        show={showInfoAlertModal}
        setShow={setShowInfoAlertModal}
        slides={alertModalList}
        onDisableClick={disableModalShow}
      />

      <SaveChangesAlert
        show={showSaveChangesAlertModal}
        setShow={setShowSaveChangesAlertModal}
        onSave={saveZones}
        onCancel={() => {
          map.zones = map.formatZones({zones: tab?.currentObject?.zones, mode: convertCoordsMode.METERS_TO_PIXELS})
          map.updateMap()
        }}
      />
    </div>
  )
}

export default MapTab
