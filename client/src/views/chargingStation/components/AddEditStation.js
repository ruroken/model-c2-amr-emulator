// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useMemo } from "react"
import {
  Button,
  Col,
  FormFeedback,
  Input,
  Label,
  Modal,
  ModalBody,
  ModalHeader,
  Row,
  Spinner
} from "reactstrap"
import { useDispatch, useSelector } from "react-redux"
import { useForm, Controller } from "react-hook-form"
import { Bounce, toast } from "react-toastify"

import { RobotSelect } from "../../components"
import { createStation, updateStation } from "../store"
import DOMPurify from "dompurify"


const AddEditStation = ({ station, show, setShow, envId }) => {
  const defaultValues = useMemo(() => ({
    serialNumber: station?.serialNumber || '',
    description: station?.description || '',
    robotId: null
  }), [station])

  const { editCreateLoading } = useSelector(state => state.chargingStation)
  const dispatch = useDispatch()

  const {
    control,
    reset,
    handleSubmit,
    formState: { errors, isDirty }
  } = useForm({ defaultValues, mode: 'onSubmit' })

  const onSubmit = async (data) => {
    const params = {      
      ...data,
      name: DOMPurify.sanitize(data.name),
      description: DOMPurify.sanitize(data.description),
      robotId: data.robotId?.value
    }
    const action = station ? updateStation({ ...params, id: station?._id }) : createStation({ ...params, envId })
    dispatch(action).unwrap().then(() => {
      setShow(false)
      toast.success(`Charging Station ${data.name} ${station ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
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
      onOpened={() => reset(defaultValues)}
      className='modal-dialog-centered modal-lg'
      onClosed={reset}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)} />
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{`${station ? 'Edit Charging Station' : 'Add Charging Station'}`}</h1>
        </div>
        <Row tag="form" className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
          <Col xs={12}>
            <Label className='form-label' for="serialNumber">Serial Number</Label>
            <Controller
              name="serialNumber"
              control={control}
              rules={{ required: 'Please provide Serial Number' }}
              render={({ field }) => (
                <Input {...field} id="serialNumber" value={field.value} invalid={!!errors.serialNumber} />
              )}
            />
            {!!errors.serialNumber && <FormFeedback>{errors.serialNumber.message}</FormFeedback>}
          </Col>
          <Col xs={12}>
            <Label className="form-label" for="description">Description</Label>
            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <Input {...field}  id="description" value={field.value} invalid={!!errors.description} />
              )}
            />
            {!!errors.description && <FormFeedback>{errors.description.message}</FormFeedback>}
          </Col>
          <Col>
            <Label className="form-label" for="robot">Robot Position</Label>
            <Controller
              name="robotId"
              control={control}
              render={({ field }) => (
                <RobotSelect
                  {...field}
                  envId={envId}
                  className='react-select'
                  classNamePrefix='select'
                  invalid={errors.robotId && true}
                  isClearable={false}
                />
              )}
            />
            {!!errors.robotId && <FormFeedback>{errors.robotId.message}</FormFeedback>}
          </Col>
          <Col xs={12} className='text-center mt-2 pt-50'>
            <Button disabled={editCreateLoading || !isDirty} type='submit' className='me-1' color='primary'>
              {editCreateLoading ? <Spinner size="sm"/> : 'Submit'}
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

export default AddEditStation
