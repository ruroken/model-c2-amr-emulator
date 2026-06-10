// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
// ** React Imports
import { Link, useParams, useHistory } from 'react-router-dom'

// ** Icons Imports
import { ChevronLeft } from 'react-feather'

// ** Custom Components
import InputPasswordToggle from '@components/input-password-toggle'

// ** Reactstrap Imports
import { Card, CardBody, CardTitle, CardText, Form, Label, Button, FormFeedback } from 'reactstrap'

// ** Styles
import '@styles/react/pages/page-authentication.scss'
import themeConfig from '@configs/themeConfig'

import useJwt from '@src/auth/jwt/useJwt'

import { toast, Bounce } from 'react-toastify'

import { useForm, Controller } from "react-hook-form"
import * as Yup from "yup"
import { yupResolver } from "@hookform/resolvers/yup"
import DOMPurify from "dompurify"

const ResetPassword = () => {
  
  const { token } = useParams()
  const history = useHistory()

  //let password

  const formSchema = Yup.object().shape({
    password: Yup.string()
      .required("Password is required")
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~])[A-Za-z\d!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~]{8,}$/,
        "Must Contain 8 Characters, One Uppercase, One Lowercase, One Number and one special case Character"),
    cpassword: Yup.string()
      .required("Confirm Password is required")
      .oneOf([Yup.ref("password")], "Passwords do not match")
  })

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm({
    defaultValues: {password: '', cpassword: ''},
    mode: "onTouched",
    resolver: yupResolver(formSchema)
  })

  const onSubmit = (data) => {
    const params = {token, newPassword: DOMPurify.sanitize(data.password)}
    //console.log(params)
    useJwt.resetPassword(params).
      then(res => {
        //console.log(res)
        toast.success(res?.data?.msg || 'Success! Password Updated.',
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
        history.push("/")
      }).catch(err => {
        //console.log(err, err.response)
        toast.error(err.response?.data?.msg || 'Reset Password Token has expired',
        { transition: Bounce, hideProgressBar: true, autoClose: 3000, position: "top-center" })
        history.push("/forgot-password")
      })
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
              Reset Password 🔒
            </CardTitle>
            <CardText className='mb-2'>Your new password must be different from previously used passwords</CardText>
            <Form className='auth-reset-password-form mt-2' onSubmit={handleSubmit(onSubmit)}>
              <div className='mb-1'>
                <Label className='form-label' for='password'>New Password</Label>
                <Controller
                  id='password'
                  name='password'
                  control={control}
                  render={({ field }) => (
                    <InputPasswordToggle className='input-group-merge' invalid={errors.password && true} {...field} />
                  )}
                />
                {errors.password && <FormFeedback>{errors.password.message}</FormFeedback>}
              </div>
              <div className='mb-1'>
                <Label className='form-label' for='cpassword'>Confirm Password</Label>
                <Controller
                  id='cpassword'
                  name='cpassword'
                  control={control}
                  render={({ field }) => (
                    <InputPasswordToggle className='input-group-merge' invalid={errors.cpassword && true} {...field} />
                  )}
                />
                {errors.cpassword && <FormFeedback>{errors.cpassword.message}</FormFeedback>}
              </div>
              <Button color='primary' block>
                Set New Password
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

export default ResetPassword
