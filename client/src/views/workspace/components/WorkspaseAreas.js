import React, { forwardRef } from 'react'

import { useForm, Controller } from 'react-hook-form'

import {Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, Table, FormFeedback} from 'reactstrap'

import { IoAddCircleOutline, IoTrashOutline } from 'react-icons/io5'
import DOMPurify from "dompurify"


export const AddWorkspaceArea = ({ show, setShow, addArea }) => {

  const defaultValues = {
    name: '',
    height: ''
  }

  const { control, reset, handleSubmit, formState: { errors } } = useForm({ defaultValues })

  const onSubmit = async (data) => {
    addArea({
      ...data,
      name: DOMPurify.sanitize(data.name),
      height: DOMPurify.sanitize(data.height)
    })
    setShow(false)
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onClosed={() => reset()}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>New Workspace Area</h1>
        </div>
        <Row tag='form' onSubmit={handleSubmit(onSubmit)}>
          <Col xs="6">
            <Label className='form-label' for='name'>Name</Label>
            <Controller
              control={control}
              name='name'
              rules={{ required: true }}
              render={({ field }) => (
                <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
              )}
            />
            {errors.name && <FormFeedback>Please select a valid Name</FormFeedback>}
          </Col>
          <Col xs="6">
            <Label className='form-label' for='height'>Height</Label>
            <Controller
              control={control}
              name='height'
              rules={{ required: true, pattern: /^[01]?\.[0-9]+|1\.?$/ }}
              render={({ field }) => (
                <Input {...field} id='height' value={field.value} invalid={errors.height && true} />
              )}
            />
            {errors.height && <FormFeedback>Please select a valid Height</FormFeedback>}
          </Col>
          <Col xs={12} className='text-center mt-2 pt-50'>
            <Button type='submit' className='me-1' color='primary'>Add</Button>
            <Button type='reset' color='secondary' outline onClick={() => setShow(false)}>Discard</Button>
          </Col>
        </Row>
      </ModalBody>
    </Modal>
  )
}

export const WorkspaseAreas = forwardRef((props, ref) => {
  const { value, onChange, setShowNewArea } = props

  return (
    <Table className="small" responsive size="sm">
      <thead>
        <tr>
          <th>Name</th><th>Height</th>
          <th><IoAddCircleOutline title="Add Area" size={15} className='me-50 cursor-pointer'
            onClick={() => setShowNewArea(true)} /></th>
        </tr>
      </thead>
      <tbody>
        {
          value.map((a, i) => {
            return (
              <tr key={i}>
                <td>{a.name}</td>
                <td>{a.height}</td>
                <td><IoTrashOutline title="Delete Area" size={15} className='me-50 cursor-pointer'
                  onClick={() => {
                    onChange(value.slice(0, i).concat(value.slice(i + 1)))
                  }} /></td>
              </tr>
            )
          })
        }
      </tbody>
    </Table>
  )
})
