// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { Modal, ModalHeader, ModalBody, Row, Col, Label, Button, Input, FormFeedback } from "reactstrap"
import { useForm, Controller } from 'react-hook-form'
import 'cleave.js/dist/addons/cleave-phone.us'

import { updateCompany, createCompany } from '../store'
import { useDispatch } from 'react-redux'

import { toast, Bounce } from 'react-toastify'
import DOMPurify from 'dompurify'

const defaultValues = {
  name: '',
  address: '',
  email: '',
  phone: '',
  contact_name: '',
  hasRobots: true,
  hasCarts: false,
  isAdvancedNavigation: false,
  comments: ''
}
const AddEditCompany = ({show, setShow, store}) => {
  const company = store?.selectedCompany

  const {
    control,
    reset,
    setValue,
    handleSubmit,
    formState: { errors }
  } = useForm({defaultValues})

  const dispatch = useDispatch()

  const onSubmit = async (data) => {
//    console.log(data)
    const params = {
      name: DOMPurify.sanitize(data.name),
      address: DOMPurify.sanitize(data.address),
      email: DOMPurify.sanitize(data.email),
      phone: DOMPurify.sanitize(data.phone),
      contact_name: DOMPurify.sanitize(data.contact_name),
      hasRobots: !!data.hasRobots,
      hasCarts: !!data.hasCarts,
      isAdvancedNavigation: !!data.isAdvancedNavigation,
      comments: DOMPurify.sanitize(data.comments)
    }

    const action = company ? updateCompany({
      ...params,
      companyId: company._id
    }) : createCompany(params)
    dispatch(action).unwrap().then((/*res*/) => {
      setShow(false)
      toast.success(`Company ${data.name} ${company ? 'updated' : 'created'}`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  })
    }).catch((err) => {
      console.error('onSubmit error: ', err)
      toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    })
  }
  const handleSelectedEvent = () => {
    const company = store?.selectedCompany
    for (const key in defaultValues) {
      setValue(key, company ? company[key] : '')
    }
  }
  const handleResetInputValues = () => {
    for (const key in defaultValues) {
      setValue(key, '')
    }
    reset()
  }
  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onOpened={handleSelectedEvent}
      onClosed={handleResetInputValues}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{company ? 'Edit Company Information' : 'Add Company'}</h1>
        </div>
        <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
        <Col md={6} xs={12}>
          <Label className='form-label' for='name'>Company Name</Label>
          <Controller
            control={control}
            name='name'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='name' value={field.value} invalid={errors.name && true} />
            )}
          />
          {errors.name && <FormFeedback>Please enter a Company Name</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='contact_name'>Contact Name</Label>
          <Controller
            control={control}
            name='contact_name'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} id='contact_name' value={field.value} invalid={errors.contact_name && true} />
            )}
          />
          {errors.contact_name && <FormFeedback>Please enter a Contact Name</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
          <Label className='form-label' for='phone'>Contact Phone</Label>
          <Controller
            control={control}
            name='phone'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} value={field.value} invalid={errors.phone && true}
              // className='form-control'
              // placeholder='1 234 567 8900'
              // options={{ phone: true, required: true, phoneRegionCode: 'US' }}
            />  
            )}
          />
          {errors.phone && <FormFeedback>Please enter a Contact Phone</FormFeedback>}
        </Col>
        <Col md={6} xs={12}>
            <Label className='form-label' for='email'>Contact Email</Label>
            <Controller
              name='email'
              control={control}
              rules={{ required: true }}
              render={({ field }) => (
                <Input {...field} id='email' type='email' invalid={errors.email && true} />
              )}
              />
              {errors.email && <FormFeedback>Please enter a valid Contact Email</FormFeedback>}
          </Col>
        <Col xs={12}>
          <Label className='form-label' for='address'>Address</Label>
          <Controller
            control={control}
            name='address'
            rules={{ required: true }}
            render={({ field }) => (
              <Input {...field} type='textarea' id='address' rows='3' value={field.value} invalid={errors.address && true} />
            )}
          />
          {errors.address && <FormFeedback>Please enter a valid Address</FormFeedback>}
        </Col>

        <Col md={6} xs={12} className="d-flex gap-3 mt-2">
          <Controller
              control={control}
              name='hasRobots'
              render={({field}) => (
                  <div className='form-check mb-1'>
                    <Input type='checkbox' id='hasRobots' {...field} checked={field.value}/>
                    <Label className='form-check-label' for='hasRobots'>
                      Robots
                    </Label>
                  </div>
              )}
          />
          <Controller
              control={control}
              name='hasCarts'
              render={({field}) => (
                  <div className='form-check mb-1'>
                    <Input type='checkbox' id='hasCarts' {...field} checked={field.value}/>
                    <Label className='form-check-label' for='hasCarts'>
                      Carts
                    </Label>
                  </div>
              )}
          />
        </Col>

          <Col md={6} xs={12} className="d-flex justify-content-between mt-2">
            <Controller
              control={control}
              name='isAdvancedNavigation'
              render={({field}) => (
                <div className='form-check mb-1'>
                  <Input type='checkbox' id='isAdvancedNavigation' {...field} checked={field.value}/>
                  <Label className='form-check-label' for='isAdvancedNavigation'>
                    Advance Navigation
                  </Label>
                </div>
              )}
            />
          </Col>

        <Col xs={12} className="mt-0">
          <Label className='form-label' for='comments'>Comments</Label>
          <Controller
            control={control}
            name='comments'
            render={({ field }) => (
              <Input {...field} type='textarea' id='comments' rows='3' value={field.value} />
            )}
          />
        </Col>
        <Col xs={12} className='text-center mt-2 pt-50'>
          <Button type='submit' className='me-1' color='primary'>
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

export default AddEditCompany
