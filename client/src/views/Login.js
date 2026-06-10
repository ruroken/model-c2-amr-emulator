// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

// ** React Imports
import {Fragment, useState} from 'react'

import { Link, useHistory } from 'react-router-dom'

import { useDispatch } from 'react-redux'
import { toast, Slide, Bounce } from 'react-toastify'
import { useForm, Controller } from 'react-hook-form'
import { Facebook, Twitter, Mail, GitHub, HelpCircle, Coffee } from 'react-feather'

// ** Custom Components
import Avatar from '@components/avatar'
import InputPasswordToggle from '@components/input-password-toggle'
import useJwt from '@src/auth/jwt/useJwt'

// ** Reactstrap Imports
import {Card, CardBody, CardTitle, CardText, Form, Label, Input, Button, Spinner} from 'reactstrap'

// ** Actions
import { handleLogin } from '@store/authentication'

// ** Styles
import '@styles/react/pages/page-authentication.scss'

import themeConfig from '@configs/themeConfig'
import DOMPurify from "dompurify"

// const ToastContent = ({ name, role }) => (
//   <Fragment>
//     <div className='toastify-header'>
//       <div className='title-wrapper'>
//         <Avatar size='sm' color='success' icon={<Coffee size={12} />} />
//         <h6 className='toast-title fw-bold'>Welcome, {name}</h6>
//       </div>
//     </div>
//     <div className='toastify-body'>
//       <span>You have successfully logged in as an {role} user. Now you can start to explore. Enjoy!</span>
//     </div>
//   </Fragment>
// )
const defaultValues = process.env.NODE_ENV === 'development' ? {
  password: process.env.REACT_APP_DEFAULT_PASSWORD,
  username: process.env.REACT_APP_DEFAULT_USERNAME
} : {}

const LoginBasic = () => {
  const [loading, setLoading] = useState(false)
  const dispatch = useDispatch()
  const history = useHistory()
  const {
    control,
    setError,
    handleSubmit,
    formState: { errors }
  } = useForm({ defaultValues })

  const onSubmit = data => {
    if (Object.values(data).every(field => field.length > 0)) {
      setLoading(true)
      useJwt
        .login({ username: DOMPurify.sanitize(data.username), password: DOMPurify.sanitize(data.password) })
        .then(res => {
          const userData = res.data.user
          const data = { ...userData, accessToken: res.data.accessToken }
          //console.log(data)
          dispatch(handleLogin(data))
          history.push("/")
          // toast.success(
          //   <ToastContent name={data.fullname || data.username || 'John Doe'} role={data.role || 'admin'} />,
          //   { icon: false, transition: Slide, hideProgressBar: true, autoClose: 2000 }
          // )
        })
        .catch(err => {
          //console.log(err, err.response)
          setLoading(false)
          toast.error(err.response?.data?.msg || 'Invalid Credentials',
            { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
        })
    } else {
      for (const key in data) {
        if (data[key].length === 0) {
          setError(key, {
            type: 'manual'
          })
        }
      }
    }
  }


  return (
    <div className='auth-wrapper auth-basic px-2'>
      <div className='auth-inner my-1'>
        <Card className='mb-1'>
          <CardBody>
            <div >
              <img src="/logo_qr.png"></img>
            </div>
            
            <div className='form-check mb-3'>
            
            <h4>Welcome To</h4>
            <h1>Quasi Cloud Connect<sup>&reg;</sup></h1>
            <h4>powered by Quasi AI<sup>&reg;</sup></h4>
            </div>
            {/* <CardText className='mb-2'>Please sign-in to your account to continue</CardText> */}
            <Form className='auth-login-form mt-2' onSubmit={handleSubmit(onSubmit)}>
              <div className='mb-1'>
                <Label className='form-label' for='login-username'>
                  Username
                </Label>
                <Controller
                  id='username'
                  name='username'
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Input
                      autoFocus
                      type='text'
                      placeholder='john'
                      invalid={errors.username && true}
                      {...field}
                    />
                  )}
                />
              </div>
              <div className='mb-1'>
                <div className='d-flex justify-content-between'>
                  <Label className='form-label' for='login-password'>
                    Password
                  </Label>
                  <Link to='/forgot-password'>
                    <small>Forgot Password?</small>
                  </Link>
                </div>
                <Controller
                  id='password'
                  name='password'
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <InputPasswordToggle className='input-group-merge' invalid={errors.password && true} {...field} />
                  )}
                />
              </div>
              <div className='form-check mb-3'>
                <Input type='checkbox' id='remember-me' />
                <Label className='form-check-label' for='remember-me'>
                  Remember Me
                </Label>
              </div>
              <Button disabled={loading} type='submit' color='primary' block >
                {loading ? <Spinner size="sm"/> : 'Sign in'}
              </Button>
            </Form>
            <br></br>
            Copyright &copy; 2017-2025 Quasi, Inc.
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

export default LoginBasic
