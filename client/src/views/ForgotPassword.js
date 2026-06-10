// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
// ** React Imports
import { Link } from 'react-router-dom'

// ** Icons Imports
import { ChevronLeft } from 'react-feather'

// ** Reactstrap Imports
import { Card, CardBody, CardTitle, CardText, Form, Label, Input, Button } from 'reactstrap'

// ** Styles
import '@styles/react/pages/page-authentication.scss'

import themeConfig from '@configs/themeConfig'
import useJwt from '@src/auth/jwt/useJwt'

import { toast, Bounce } from 'react-toastify'
import { useForm, Controller } from "react-hook-form"

import { renderToStaticMarkup } from 'react-dom/server'
import DOMPurify from "dompurify"

const ForgotPasswordTemplate = () => {
  return (
    <>
    Hi {"{{fullname}}"}, <br/><br/>
    You are receiving this bacase you (or someone else) have requested the reset of the password for your account.<br/><br/>
    Please click on the folloing link, or paste this into your browser to complete the process within {"{{expiration}}"} minutes of receiving it:<br/><br/>
    {"{{href}}"}/{"{{token}}"}<br/><br/>
    if you did not request this, please ignore this email and you password will remain unchanged.<br/>
    </>
  )
}


const ForgotPassword = () => {
  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm({
    defaultValues: {email: ''}
  })

  const onSubmit = async (data) => {

    const href = `${window.location.origin}/reset-password`
    const email = DOMPurify.sanitize(data.email)
    const html_template = renderToStaticMarkup(<ForgotPasswordTemplate />)
    const subject_template = 'Reset Password Link'
    try {
      await useJwt.forgotPassword({email, href, subject_template, html_template})
    } catch (e) {
      console.error('forgot-passwrod error:', e)
    }
    toast.success('Password Reset Email Sent!',
    { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })

  }
  return (
    <div className='auth-wrapper auth-basic px-2'>
      <div className='auth-inner my-2'>
        <Card className='mb-0'>
          <CardBody>
            <Link className='brand-logo' to='/' onClick={e => e.preventDefault()}>
              <img src={themeConfig.app.appLogoImage} alt='logo' width='35px'/>
              <h2 className='brand-text text-primary ms-1 mt-1'>{themeConfig.app.appName}</h2>
            </Link>
            <CardTitle tag='h4' className='mb-1'>
              Forgot Password? 🔒
            </CardTitle>
            <CardText className='mb-2'>
              Enter your email and we'll send you instructions to reset your password
            </CardText>
            <Form className='auth-forgot-password-form mt-2' onSubmit={handleSubmit(onSubmit)}>
              <div className='mb-1'>
                <Label className='form-label' for='email'>
                  Email
                </Label>
                <Controller
                  id='email'
                  name='email'
                  control={control}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Input
                      autoFocus
                      type='email'
                      placeholder='john@example.com'
                      invalid={errors.email && true}
                      {...field}
                    />
                  )}
                />
                {/* <Input type='email' id='email' placeholder='john@example.com' autoFocus /> */}
              </div>
              <Button color='primary' block>
                Send reset link
              </Button>
            </Form>
            <p className='text-center mt-2'>
              <Link to='/login'>
                <ChevronLeft className='rotate-rtl me-25' size={14} />
                <span className='align-middle'>Back to login</span>
              </Link>
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

export default ForgotPassword
