// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { useState, useEffect } from 'react'
// ** Reactstrap Imports
import {
  Card,
  Row,
  Col,
  Modal,
  Input,
  Label,
  Button,
  CardBody,
  CardText,
  CardTitle,
  ModalBody,
  ModalHeader,
  FormFeedback, Spinner
} from 'reactstrap'

// ** Third Party Components
import Select from 'react-select'
import { User, Check, X, Youtube } from 'react-feather'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { toast, Slide, Bounce } from 'react-toastify'
import DOMPurify from 'dompurify'

// ** Utils
import { selectThemeColors, randomAsciiString, isMe, amIAdmin, isViewOnly} from '@utils'

import { createUser, updateUserAdmin, updateUser } from '../store'
import {useDispatch, useSelector} from 'react-redux'

import { CompanySelectTypeAhead } from '../../components'
import { roleOptions } from '.'
// ** Styles
import '@styles/react/libs/react-select/_react-select.scss'
import { renderToStaticMarkup } from 'react-dom/server'
import useJwt from '@src/auth/jwt/useJwt'

const InviteEmailTemplate = () => {
  return (
    <>
    Hi {"{{fullname}}"}, <br/><br/>
    An administrator has created a new account for you.<br/><br/>
    Please click on the folloing link, or paste this into your browser to complete the process within {"{{expiration}}"} minutes of receiving it:<br/><br/>
    {"{{href}}"}/{"{{token}}"}<br/><br/>
    </>
  )
}

const defaultValues = {
  username: '',
  firstName: '',
  lastName: '',
  email: '',
  role: roleOptions[0],
  // password: '',
  // passwordConf: '',
  company: null
}

const SignupSchema = yup.object().shape({
  username: yup.string().min(3, 'Username should be minimun 3 characters').required('Username is required'),
  email: yup.string().email().required('Email is required'),
  firstName: yup.string().required('First Name is required'),
  lastName: yup.string().required('Last Name is required'),
  role: yup.object().required('Role is required')
})

const checkIsValid = data => {
  if (data) {}
//  return Object.values(data).every(field => (typeof field === 'object' ? field !== null : field.length > 0))
  return true
}

const AddEditUser = ({show, setShow, user}) => {

  const [disableSubmit, setDisableSubmit] = useState(false)
  const { editCreateLoading } = useSelector(state => state.users)

  // ** Hooks
  const {
    control,
    reset,
    setError,
    setValue,
    handleSubmit,
    watch,
    formState: { errors, isValid }
  } = useForm({defaultValues, mode: 'all', resolver: yupResolver(SignupSchema)})
  const role = watch('role')
  // ** Store Vars
    useEffect(() => {
    if (role?.value === 'admin') {
      setValue('company', null)
    }
  }, [role, setValue])
  
  const dispatch = useDispatch()

  const onSubmit = async(data) => {
    setDisableSubmit(true)
    if (data?.role?.value !== 'admin' && !data?.company) {
      toast.error('Company field required!',
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
      return
    }
    if (isValid) {
      let fullname = data.firstName
      if (data.lastName.length > 0) fullname = fullname.concat(' ').concat(data.lastName)
      const params = {
        companyId: (data.company ? data.company.value : 'CLEAR'),
        role: data.role.value,
        username: DOMPurify.sanitize(data.username),
        fullname: DOMPurify.sanitize(fullname),
        email: DOMPurify.sanitize(data.email)
      }

      if (data.permissionType) {
        params.permissionType = 'view_only'
      }

      const action = user ? (isMe(user) ? updateUser(params) : updateUserAdmin({
        ...params,
        userId: user._id
      })) : createUser({
        ...params,
        password: randomAsciiString(20)
      })
      dispatch(action).unwrap().then(async(/*res*/) => {
//        console.log('onSubmit res: ', res)
        toast.success(`User ${data.username} ${user ? 'updated' : 'created'}`,
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  }
        )
        if (!user) {
          // send an invite email for a newly created user
          try {
            const href = `${window.location.origin}/reset-password`
            const email = data.email
            const html_template = renderToStaticMarkup(<InviteEmailTemplate />)
            const subject_template = 'Invite Reset Password Link'
            await useJwt.forgotPassword({email, href, subject_template, html_template})
            toast.success(`Email is sent to ${email}`,
              { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  }
            )
          } catch (e) {
            console.error(e)
          }
        }
        setDisableSubmit(false)
        setShow(false)

      }).catch((err) => {
        setDisableSubmit(false)
//        console.log('onSubmit error: ', err)
        if (err === 'Username already exists') {
          setError('username', {type: 'manual', message: err},  { shouldFocus: true })
        } else {
          toast.error(err || 'Error',
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
        }
      })

    } else {
      for (const key in data) {
        if (data[key]?.length === 0) {
          setError(key, {
            type: 'manual'
          })
        }
      }
    }
  }
  const handleSelectedEvent = () => {
    const names = user ? user.fullname.split(' ') : ['', '']
    setValue('username', user?.username || '')
    setValue('email', user?.email || '')
    setValue('firstName', names[0] || '')
    setValue('lastName', names[1] || '')
    const rk = user?.role || 'user'
    const r = roleOptions.filter((r) => (r.value === rk))
    setValue('role', r[0])
    setValue('company', user?.company ? {value: user.company._id, label: user.company.name} : null)
    setValue('permissionType', isViewOnly(user))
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
      onClosed={reset}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{user ? 'Edit User Information' : 'Add User'}</h1>
        </div>
        <Row tag='form' className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
          <Col md={6} xs={12}>
            <Label className='form-label' for='firstName'>First Name</Label>
            <Controller
              control={control}
              name='firstName'
              render={({ field }) => (
                <Input {...field} id='firstName' value={field.value} invalid={errors.firstName && true} />
              )}
            />
            {errors.firstName && <FormFeedback>{errors.firstName.message}</FormFeedback>}
          </Col>
          <Col md={6} xs={12}>
            <Label className='form-label' for='lastName'>Last Name</Label>
            <Controller
              name='lastName'
              control={control}
              render={({ field }) => (
              <Input {...field} id='lastName' value={field.value} invalid={errors.lastName && true} />
              )}
            />
            {errors.lastName && <FormFeedback>{errors.lastName.message}</FormFeedback>}
          </Col>
          {!user && <Col xs={12}>
            <Label className='form-label' for='username'>Username</Label>
            <Controller
              name='username'
              control={control}
              render={({ field }) => (
                <Input {...field} id='username' invalid={errors.username && true} />
              )}
            />
            {errors.username && <FormFeedback>{errors.username.message}</FormFeedback>}
          </Col> 
          }
          <Col md={6} xs={12}>
            <Label className='form-label' for='email'>Email</Label>
            <Controller
              name='email'
              control={control}
              render={({ field }) => (
                <Input {...field} id='email' type='email' invalid={errors.email && true} />
              )}
              />
              {errors.email && <FormFeedback>{errors.email.message}</FormFeedback>}
          </Col>
          {!isMe(user) && amIAdmin() && <Col md={6} xs={12}>
            <Label className='form-label' for='role'>Role</Label>
            <Controller
              name='role'
              control={control}
              render={({ field }) => (
                <Select
                  id='role'
                  isClearable={false}
                  className='react-select'
                  classNamePrefix='select'
                  options={roleOptions}
                  {...field}
                />
                )}
            />
            {errors.role && <FormFeedback>{errors.role.message}</FormFeedback>}
          </Col>}

          {!isMe(user) && amIAdmin() && (
              <>
                <Col xs={6}></Col>

                <Col xs={6}>
                  <Controller
                      control={control}
                      name='permissionType'
                      render={({field}) => (
                          <div className='form-check'>
                            <Input type='checkbox' id='permissionType' {...field} checked={field.value}/>
                            <Label className='form-check-label' for='permissionType'>
                              View Only Access
                            </Label>
                          </div>
                      )}
                  />
                </Col>
              </>
          )}

          {!isMe(user) && amIAdmin() && role?.value !== 'admin' && <Col xs={12}>
            <Label className='form-label' for='company'>Company</Label>
            <Controller
              name='company'
              control={control}
              // rules={{ required: role?.value !== 'admin' }}
              render={({ field }) => (
                <CompanySelectTypeAhead
                  {...field}
                  id='company' 
                  className='react-select'
                  classNamePrefix='select'
                  isClearable={true}
                  invalid={errors.company && true}
                  selected={field.value ? [field.value] : []}
                  onChange={selected => field.onChange(selected && selected.length > 0 ? selected[0] : null)}
                />
              )}
              />
            {errors.company && <FormFeedback>{errors.company.message}</FormFeedback>}
          </Col>}

          <Col xs={12} className='text-center mt-2 pt-50'>
            <Button disabled={editCreateLoading} type='submit' className='me-1' color='primary'>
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

export default AddEditUser
