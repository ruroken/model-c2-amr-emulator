// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {Button, Col, FormFeedback, Input, Label, Modal, ModalBody, ModalHeader, Row, Spinner} from "reactstrap"
import { useForm, Controller } from "react-hook-form"
import { useDispatch, useSelector } from "react-redux"
import { Bounce, toast } from "react-toastify"
import * as Yup from 'yup'
import { yupResolver } from "@hookform/resolvers/yup"
import { updatePasswordAdmin, updatePasswordUser } from "../store"
import {isMe, amIAdmin} from '@utils'
import InputPasswordToggle from "../../../@core/components/input-password-toggle"
import DOMPurify from "dompurify"

const passwordErrorMessage = 'Must Contain 8 Characters, One Uppercase, One Lowercase, One Number and one special case Character'
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~])[A-Za-z\d!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~]{8,}$/

const defaultValues = {
  newPassword: '',
  confirmPassword: '',
  oldPassword: ''
}

const EditPassword = ({show, setShow, user}) => {
  const dispatch = useDispatch()
  const { editCreateLoading } = useSelector(state => state.users)
  
  const formSchema = Yup.object().shape({
    newPassword: Yup.string()
      .required("Password is required")
      .matches(
        passwordRegex,
        passwordErrorMessage
      )
      .notOneOf([Yup.ref("oldPassword")], 'Old and new passwords must be different'),
    
    confirmPassword: Yup.string()
      .required("Confirm Password is required")
      .oneOf([Yup.ref("newPassword")], "Passwords do not match"),
    
    ...(isMe(user) ? {
      oldPassword: Yup.string()
        .required('Old password is required')
        .matches(passwordRegex, passwordErrorMessage)
    } : {})
  })
  
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: {errors}
  } = useForm({
    defaultValues,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    resolver: yupResolver(formSchema)
  })
  
  const onSubmit = (data) => {
    //if (!isValid) return
    const { confirmPassword, newPassword, ...rest } = data

    const action = !isMe(user) && amIAdmin() ? updatePasswordAdmin({...rest, newPassword: DOMPurify.sanitize(newPassword), id: user._id}) : updatePasswordUser({
      newPassword: DOMPurify.sanitize(newPassword),
      ...rest
    })
    
    dispatch(action).unwrap()
      .then(() => {
        setShow(false)
        toast.success(`User password updated`,
          { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"  }
        )
      })
      .catch(err => {
        //console.log(err)
        if (err === 'Invalid Old Password') {
          setError('oldPassword', {type: 'manual', message: err},  { shouldFocus: true })
        } else {
          toast.error(err || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
        }
      })
  }
  
  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      centered
      isOpen={show}
      toggle={setShow}
      onClosed={reset}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)} />
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>Change Password</h1>
        </div>
        <Row tag="form" className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
          {isMe(user) && (
            <Col xs={12}>
              <Label className="form-label" for="oldPassword">Old Password</Label>
              <Controller
                control={control}
                name="oldPassword"
                render={({ field }) => (
                  <InputPasswordToggle className='input-group-merge' {...field} value={field.value} invalid={!!errors.oldPassword}/>
                )}
              />
              {errors.oldPassword && <FormFeedback>{errors.oldPassword.message}</FormFeedback>}
            </Col>
          )}
          <Col xs={12}>
            <Label for="newPassword">New Password</Label>
            <Controller
              control={control}
              name="newPassword"
              render={({ field }) => (
                <InputPasswordToggle className='input-group-merge' {...field} invalid={!!errors.newPassword}/>
              )}
            />
            {errors.newPassword && <FormFeedback>{errors.newPassword?.message}</FormFeedback>}
          </Col>
          <Col xs={12}>
            <Label for="confirmPassword">Confirm New Password</Label>
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field}) => (
                <InputPasswordToggle className='input-group-merge' {...field} invalid={!!errors.confirmPassword}/>
              )}
            />
            {errors.confirmPassword && <FormFeedback>Passwords must be the same</FormFeedback>}
          </Col>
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

export default EditPassword
