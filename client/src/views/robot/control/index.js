
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState } from 'react'
import { useParams } from 'react-router-dom'
import {Card, CardTitle, Row, Col, CardBody, Button, Input, InputGroup, InputGroupText} from 'reactstrap'

import { toast, Bounce } from 'react-toastify'

const { useRobotConnect } = require('../hooks/useRobotConnect')

// ** Styles
import { BsArrow90DegLeft, BsArrow90DegRight } from "react-icons/bs"
import { ImArrowUpLeft, ImArrowUp, ImArrowUpRight, ImArrowLeft, ImArrowRight, ImArrowDownLeft, ImArrowDown, ImArrowDownRight } from "react-icons/im"

const RobotControl = () => {
  const { id } = useParams()

  const onRobotMessage = (type, value) => {
    if (type === 'errMsg') {
      toast.error(value, {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 5000,
        position: "top-center"
      })
    } else {
      console.error(`Unknown message from server: ${type}`)
    }
  }

  const [, robot, renderRobotConnect, sendRobotConnect] = useRobotConnect(id, onRobotMessage)

  const [armPosition, setArmPosition] = useState(600)
  const [tiltPosition, setTiltPosition] = useState(0)

  const CMD_VEL_LINEAR_SPEED = .5
  const CMD_VEL_LINEAR_SPEED_SQRT = Math.sqrt(CMD_VEL_LINEAR_SPEED)

  const sendMessage = (message) => {
    if (!sendRobotConnect({ robotId: id, ...message })) {
      toast.error('No connection to server', {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 2000,
        position: "top-center"
      })
    }
  }

  //console.log('store.selectedRobot', store.selectedRobot)
  return renderRobotConnect || (
    <div>
      <CardTitle tag='h4'>Manual Control &rarr; {robot.serialNumber}</CardTitle>
          <Col>
            <Card >
              <CardBody>
                <Row >
                  <Col >
                    <div>Move:</div>
                    <div className='move-block'>
                      <Button color='primary px-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { x: CMD_VEL_LINEAR_SPEED_SQRT, y: CMD_VEL_LINEAR_SPEED_SQRT } }
                        })}>
                        <ImArrowUpLeft size={16} />
                      </Button>
                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { x: CMD_VEL_LINEAR_SPEED } }
                        })}>
                        <ImArrowUp size={16} />
                      </Button>
                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { x: CMD_VEL_LINEAR_SPEED_SQRT, y: -CMD_VEL_LINEAR_SPEED_SQRT } }
                        })}>
                        <ImArrowUpRight size={16} />
                      </Button>

                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { y: CMD_VEL_LINEAR_SPEED } }
                        })}>
                        <ImArrowLeft size={16} />
                      </Button>
                      <Button color='primary p-1 mb-1 stop-move-btn' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: {}
                        })}>
                        Stop
                      </Button>
                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { y: -CMD_VEL_LINEAR_SPEED } }
                        })}>
                        <ImArrowRight size={16} />
                      </Button>

                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { x: -CMD_VEL_LINEAR_SPEED_SQRT, y: CMD_VEL_LINEAR_SPEED_SQRT } }
                        })}>
                         <ImArrowDownLeft size={16} />
                      </Button>
                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { x: -CMD_VEL_LINEAR_SPEED_SQRT } }
                        })}>
                        <ImArrowDown size={16} />
                      </Button>
                      <Button color='primary p-1 mb-1' onClick={() => sendMessage(
                        {
                          type: 'twist',
                          value: { linear: { x: -CMD_VEL_LINEAR_SPEED_SQRT, y: -CMD_VEL_LINEAR_SPEED_SQRT } }
                        })}>
                        <ImArrowDownRight size={16} />
                      </Button>
                    </div>
                  </Col>

                  <Col>
                    <div>
                      <div>Rotate Left:</div>
                      <div className='width-90-per d-flex flex-wrap justify-content-between flex-grow-1'>
                        <Button color='primary narrow-btn width-45-per mb-1'
                          onClick={() => sendMessage({ type: 'twist', value: { angular: { z: 1 } } })}>
                          <BsArrow90DegLeft size={60} />
                        </Button>
                      </div>
                    </div>
                  </Col>

                  <Col>
                    <div>
                      <div>Rotate Right:</div>
                      <div className='width-90-per d-flex flex-wrap justify-content-between flex-grow-1'>
                        <Button color='primary narrow-btn width-45-per mb-1'
                          onClick={() => sendMessage({ type: 'twist', value: { angular: { z: -1 } } })}>
                          <BsArrow90DegRight size={60} />
                        </Button>
                      </div>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Row className='gx-0 justify-content-between mb-1'>
                  <Col className='p-0 mt-xl-0 d-flex'>
                    <div className='width-50-per'>
                      Door:
                      <div className='width-90-per d-flex justify-content-between'>
                        <Button color='primary p-1 width-45-per' onClick={() => sendMessage({type: 'door', value: 'open'})}>Open</Button>
                        <Button color='primary p-1 width-45-per' onClick={() => sendMessage({type: 'door', value: 'close'})}>Close</Button>
                      </div>
                    </div>
                    <div className='width-50-per'>
                      Gripper:
                      <div className='width-90-per d-flex justify-content-between'>
                        <Button color='primary p-1 width-45-per' onClick={() => sendMessage({type: 'action', value: '#gripper_open'})}>Open</Button>
                        <Button color='primary p-1 width-45-per' onClick={() => sendMessage({type: 'action', value: '#gripper_close'})}>Close</Button>
                      </div>
                    </div>

                </Col>
              </Row>

                <Row className='gx-0 justify-content-between'>
                  <Col className='p-0 mt-xl-0'>
                    Arm:

                    <div className='mb-1 d-flex justify-content-between width-45-per'>
                      <Button color='primary p-1 width-45-per narrow-btn' onClick={() => sendMessage({type: 'action', value: '#arm_fold'})}>Fold</Button>
                      <Button color='primary p-1 width-45-per narrow-btn' onClick={() => sendMessage({type: 'action', value: '#arm_unfold'})}>Unfold</Button>
                    </div>

                    <div>
                      Realsense Camera:
                      <div className='d-flex flex-wrap mb-1'>
                        <Button color='primary p-1 mr-1'
                          onClick={() => { sendMessage({ type: 'action', value: '#realsense_straight' }); setTiltPosition(0) }}>Horizontal</Button>
                        <Button color='primary p-1 mr-1'
                          onClick={() => { sendMessage({ type: 'action', value: '#realsense_down27' }); setTiltPosition(27) }}>Tilt down 27°</Button>
                        <Button color='primary p-1 mr-1'
                          onClick={() => { sendMessage({ type: 'action', value: '#realsense_down45' }); setTiltPosition(45) }}>Tilt down 45°</Button>
                        <div className='d-inline-block mr-1'>
                          <InputGroup>
                          <Button color="primary p-1"
                            onClick={() => tiltPosition >= 0 && sendMessage({ type: 'realsense-tilt', value: 0.01745329 * tiltPosition })}>Tilt down</Button>
                          <Input type="number" style={{ width: 80 }} min='0' max='45'
                            placeholder="Tilt position, degrees"
                            value={tiltPosition} onChange={(e) => setTiltPosition(Math.min(parseInt(e.target.value), 45))} />
                          <InputGroupText>&deg;</InputGroupText>
                          </InputGroup>
                        </div>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({ type: 'action', value: '#realsense_take_picture' })}>Take Picture</Button>
                      </div>
                    </div>

                    <div>
                     Arm Fixed Position:
                     <div className='d-flex flex-wrap'>
                       <div className='mb-1'>
                         <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#arm_pickup1'})}>Pick Up 1</Button>
                         <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#arm_pickup2'})}>Pick Up 2</Button>
                         <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#arm_pickup3'})}>Pick Up 3</Button>
                       </div>
                       <div>
                         <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#arm_carry1'})}>Carry 1</Button>
                         <Button color='primary p-1' onClick={() => sendMessage({type: 'action', value: '#arm_carry2'})}>Carry 2</Button>
                       </div>
                     </div>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col>
            <Card>
              <CardBody>
                <Row className='gx-0 justify-content-between mb-1'>
                  <Col className='p-0 mt-xl-0'>
                    Display:
                    <div className='d-flex flex-wrap'>
                    <div className='mb-1'>
                      <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#display_message_1'})}>Demo 1</Button>
                      <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#display_message_2'})}>Demo 2</Button>
                      <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#display_message_3'})}>Demo 3</Button>
                    </div>
                    <div className='mb-1'>
                      <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'display', value: 'demo4'})}>Demo 4</Button>
                      <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'display', value: 'demo5'})}>Demo 5</Button>
                      <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'display', value: 'demo6'})}>Demo 6</Button>
                    </div>
                      <div className='mb-1'>
                        <Button color='primary p-1' onClick={() => sendMessage({type: 'display', value: 'demo7'})}>Demo 7</Button>
                      </div>
                    </div>
                  </Col>
                </Row>

                <Row className='gx-0 justify-content-between mb-1'>
                  <Col className='p-0 mt-xl-0'>
                    LED Strip:
                    <div className='d-flex flex-wrap'>
                      <div className='mb-1'>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'led', value: 'demo1'})}>Demo 1</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'led', value: 'demo2'})}>Demo 2</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'led', value: 'demo3'})}>Demo 3</Button>
                      </div>
                      <div className='mb-1'>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'led', value: 'demo4'})}>Demo 4</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'led', value: 'demo5'})}>Demo 5</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'led', value: 'demo6'})}>Demo 6</Button>
                      </div>
                      <div className='mb-1'>
                        <Button color='primary p-1' onClick={() => sendMessage({type: 'led', value: 'demo7'})}>Demo 7</Button>
                      </div>
                    </div>
                  </Col>
                </Row>

                <Row className='gx-0 justify-content-between'>
                  <Col className='p-0 mt-xl-0'>
                    Speaker:
                    <div className='d-flex flex-wrap'>
                      <div className='mb-1'>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#play_sound_1'})}>Demo 1</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#play_sound_2'})}>Demo 2</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#play_sound_3'})}>Demo 3</Button>
                      </div>
                      <div className='mb-1'>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#play_text_1'})}>Demo 4</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#play_text_2'})}>Demo 5</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({type: 'action', value: '#play_text_3'})}>Demo 6</Button>
                      </div>
                      <div className='mb-1'>
                        <Button color='primary p-1' onClick={() => sendMessage({type: 'action', value: '#play_text_4'})}>Demo 7</Button>
                      </div>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <Row className='gx-0 justify-content-between mb-1'>
                  <Col className='p-0 mt-xl-0'>
                    Calibration Mode:
                    <div className='d-flex flex-wrap'>
                      <div className='mb-1'>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({ type: 'calibration', value: 'motors_start' })}>Start Motors</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({ type: 'calibration', value: 'motors_stop' })}>Stop Motors</Button>
                      </div>
                      <div className='mb-1'>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({ type: 'calibration', value: 'arm_car' })}>Calibrate Arm Car</Button>
                        <Button color='primary p-1 mr-1' onClick={() => sendMessage({ type: 'calibration', value: 'arm' })}>Calibrate Arm</Button>
                      </div>
                    </div>
                  </Col>
                </Row>
                <Row className='gx-0 justify-content-between'>
                  <Col className='p-0 mt-xl-0'>
                    Arm Position:
                    <InputGroup style={{ width: 250 }}>
                      <Input type="number"
                        placeholder="Arm position above floor"
                        value={armPosition} onChange={(e) => setArmPosition(parseInt(e.target.value))}
                        onKeyPress={(e) => { if (!/[0-9]/.test(e.key)) e.preventDefault() }} />
                      <InputGroupText>mm</InputGroupText>
                      <Button color="primary p-1 mr-1" onClick={() => sendMessage({ type: 'arm-position', value: .001 * armPosition })}>Apply</Button>
                    </InputGroup>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
    </div>
  )
}

export default RobotControl
