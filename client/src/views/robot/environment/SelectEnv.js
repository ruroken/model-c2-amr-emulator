// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { Button, Label, Col, Row, Modal, ModalBody, ModalHeader } from "reactstrap"
import { EnvironmentSelect } from '../../components'
import { useForm, Controller } from 'react-hook-form'

const SelectEnv = ({ show, setShow, robot, setEnvironment }) => {

  const defaultValues = {
    environment: {
      value: robot?.environment?._id,
      label: robot?.environment?.name
    }
  }

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid }
  } = useForm({ defaultValues, mode: 'onChange' })

  const onSubmit = async (data) => {
    console.log('data', data, isValid, errors)
    if (!isValid) return
    setShow(false)
    setEnvironment({id: data.environment.value, name: data.environment.label})
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className="modal-dialog-centered modal-lg"
      onClosed={() => reset(defaultValues)}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)} />
      <ModalBody className="px-sm-5 mx-50 pb-5">
        <div className='text-center mb-2'>
          <h1 className='mb-1'>Assign Robot Environment</h1>
        </div>
        <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
          <Col md={12} xs={12} >
            <Label className='form-label' for='environment'>Environment</Label>
            <Controller
              name="environment"
              control={control}
              render={({ field }) => (
                <EnvironmentSelect
                  id='environment'
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={false}
                  companyId={robot.company?._id}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </Col>
          <Col xs={12} className="text-center">
            <Button color="primary" type="submit" className="me-1">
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

export default SelectEnv
