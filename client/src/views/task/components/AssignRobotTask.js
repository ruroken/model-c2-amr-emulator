// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useState} from 'react'

import {Button, Col, FormFeedback, Modal, ModalBody, ModalHeader, Spinner} from "reactstrap"
import {useForm, Controller} from "react-hook-form"

import {useDispatch} from "react-redux"
import {Bounce, toast} from "react-toastify"

import {RobotSelect} from "../../components"
import {updateTask} from "../store"

const defaultValues = {
  robotId: null
}

const AssignRobotTask = ({ task, show, setShow, envId }) => {

  const [disableSubmit, setDisableSubmit] = useState(false)

  const {
    control,
    reset,
    setValue,
    handleSubmit,
    formState: { errors, isValid }
  } = useForm({ defaultValues, mode: "onChange" })

  const dispatch = useDispatch()

  const handleSelectedEvent = () => {
    setValue('robotId', task?.robot ? {
      label: task.robot.serialNumber,
      value: task.robot._id} : null)
  }

  const onSubmit = (data) => {
    const params = {
      taskId: task._id,
      robotId: data.robotId.value
    }
    setDisableSubmit(true)
    dispatch(updateTask({...params})).unwrap()
      .then(() => {
        setDisableSubmit(false)
        setShow(false)
        toast.success(`Robot ${data.robotId?.label} successfully assigned`,
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
      })
      .catch(err => {
        console.error('Assign error: ', err)
        setDisableSubmit(false)
        toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      })
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className="modal-dialog-centered modal-lg"
      onClosed={reset}
      onOpened={handleSelectedEvent}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)} />
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{`${task?.robot ? 'Reassign' : 'Assign'}`} Task to Robot:</h1>
        </div>
        <form action="#" onSubmit={handleSubmit(onSubmit)}>
          <Controller
            control={control}
            name="robotId"
            rules={{required: true}}
            render={({field}) => (
              <RobotSelect
                {...field}
                envId={envId}
                invalid={errors.robotId && true}
                className='react-select'
                classNamePrefix='select'
              />
            )}
          />
          {errors.robotId && <FormFeedback>{errors.robotId.message}</FormFeedback>}
          <Col xs={12} className="text-center mt-2 pt-50">
            <Button color="primary" disabled={disableSubmit} type="submit" className="me-1">
              {disableSubmit ? <Spinner size="sm"/> : 'Submit'}
            </Button>
            <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>Discard</Button>
          </Col>
        </form>
      </ModalBody>
    </Modal>
  )
}

export default AssignRobotTask
