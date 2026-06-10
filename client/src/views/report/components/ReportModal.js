// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from 'react'
import * as yup from 'yup'
import { useForm, Controller } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import {useSelector} from "react-redux"
import {
  Button,
  Col,
  FormFeedback,
  Label,
  Modal,
  ModalBody,
  ModalHeader,
  Row
} from "reactstrap"
import { DatePicker, FormatPicker, RobotMultiSelect, TaskFilteredStatusSelect } from "../../components"
import {amIAdmin, camelCaseToCapitalCase} from "../../../utility/Utils"
import Report from '../../../services/Report'
import Company from "../../../services/Company"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {getUserData} from "../../../auth/utils"

/*robot: yup.object().required('Robot is required'),
  taskType: yup.object().notRequired(),
  dateFrom: yup.date().required('Date from is required'),
  dateTo: yup.date().required('Date to is required'),
  format: yup.string().required('Format is required')*/
/*
 Props: defaultValues. Build yupSchema from default values types (typeof null -> 'object'). All field required
 fields: [], field object -> { label, component: default is Input from reactstrap, name, ...rest }
 */

const inputComponents = {
  robot: RobotMultiSelect,
  taskType: TaskFilteredStatusSelect,
  dateFrom: DatePicker,
  dateTo: DatePicker,
  format: FormatPicker
}

const getDefaultValues = (type) => {
  return {
    robot: [],
    ...(type === 'task' && {taskType: {value: 'all', label: 'All'}}),
    dateFrom: '',
    dateTo: '',
    format: {value: 'excel', label: 'Excel'}
  }
}

const constructYupSchema = (values) => {
  const schema = {}
  Object.keys(values).forEach(key => {
    const message = `${camelCaseToCapitalCase(key)} is required`
    schema[key] = key !== 'robot' ? yup[typeof values[key]]().typeError(message).required(message) : yup.array().required(message)
  })
  return schema
}

const ReportModal = ({companyId, show, setShow, type}) => {
  const api = companyId ? new Company(companyId) : !amIAdmin() ? new Company(getUserData()?.company._id) :  new Report()
  const [loading, setLoading] = useState(false)
  const [requestError, setRequestError] = useState('')
  const defaultValues = getDefaultValues(type)
  const yupSchema = yup.object().shape(constructYupSchema(defaultValues))
  const {
    formState: {errors},
    handleSubmit,
    reset,
    control,
    clearErrors
  } = useForm({defaultValues, mode: 'onSubmit', resolver: yupResolver(yupSchema)})

  const { userData } = useSelector(state => state.auth)

  const onSubmit =  async (data) => {
    setLoading(true)
    const robots = data.robot.map((item) => item.value)
    const query = {
      robot: robots,
      startDate: data.dateFrom,
      endDate: data.dateTo,
      format: data.format.value
    }
    console.log('companyId', companyId)
    if (type === 'task' && data.taskType.value !== 'all') {
      query.status = data.taskType.value
    }

    await api.downloadReport({
      url: type,
      filename: `${type.charAt(0).toUpperCase() + type.slice(1)} Report.${data.format.value}`,
      query
    }).then((err) => {
      setRequestError(err)
      if (err === '') {
        setShow(false)
      }
    }).finally(() => {
      setLoading(false)
    })

  }

  return (
      <Modal
        backdrop="static"
        keyboard={false}
        modalClassName="modal-dialog-backdrop"
          isOpen={show}
          onOpened={() => {
            reset(defaultValues)
            setRequestError('')
          }}
          className='modal-dialog-centered modal-md'
          toggle={() => setShow(!show)}
          onClosed={clearErrors}
      >
        <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}/>
        <ModalBody className='px-sm-5 mx-50 pb-5'>
          <div className='text-center mb-2'>
            <h1 className='mb-1 text-capitalize'>{type} Report</h1>
          </div>
          <Row tag="form" onSubmit={handleSubmit(onSubmit)} className=" flex-column gy-1 align-items-center">
            {Object.keys(defaultValues).map(key => {
              const InputComponent = inputComponents[key]
              return (
                  <Col key={key} xs={10}>
                    <Label for={key} className="form-label">{camelCaseToCapitalCase(key)}</Label>
                    <Controller
                        name={key}
                        control={control}
                        render={({ field }) => {
                          return (
                              <InputComponent
                                  {...field}
                                  className='react-select'
                                  classnameprefix='select'
                                  invalid={errors[key]}
                                  companyId={companyId || !amIAdmin() ? userData?.company._id : null}
                              />
                          )
                        }}
                    />
                    {!!errors[key] && <FormFeedback>{errors[key].message}</FormFeedback>}
                  </Col>
              )
            })}
            {requestError && (
                <Col xs={9} className="text-center text-danger">
                  <span>{requestError}</span>
                </Col>
            )}
            <Col xs={12} className="text-center mt-2 pt-50">
              <Button color="primary" className='me-1' type="submit" disabled={loading}>
                {loading ? <LoadingSpinner customClass='button-loader' /> : 'Submit'}
              </Button>
              <Button type="reset" color="secondary" outline onClick={() => setShow(false)}>Discard</Button>
            </Col>
          </Row>
        </ModalBody>
      </Modal>
  )
}

export default ReportModal
