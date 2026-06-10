// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useMemo, useState} from "react"
import {
  Row,
  Col,
  Input,
  Label,
  Modal,
  ModalBody,
  FormFeedback,
  ModalHeader,
  Button,
  Spinner
} from "reactstrap"
import {Controller, useForm} from "react-hook-form"
import { toast, Bounce } from 'react-toastify'
import {useDispatch} from "react-redux"

import {updateCompany} from "../store"
import DOMPurify from "dompurify"


const CostEstimates = ({show, setShow, company}) => {
  const [loading, setLoading] = useState(false)

  const defaultValues = useMemo(() => ({
    chargeCost: company?.costModule?.chargeCost || 0.14,
    maintenanceAdjuster: company?.costModule?.maintenanceAdjuster || 50.00,
    taskCost: company?.costModule?.taskCost || 0.00,
    taskProfit: company?.costModule?.taskProfit || 25
  }), [company])

  const {
    control,
    reset,
    handleSubmit,
    formState: { errors }
  } = useForm({defaultValues, mode: 'onSubmit'})

  const dispatch = useDispatch()

  const onSubmit = async (data) => {
    setLoading(true)
    
    const params = {
      taskProfit: DOMPurify.sanitize(data.taskProfit)
    }
    
    try {
      await dispatch(updateCompany({companyId: company?._id, ...params}))
      toast.success(`ROI Estimates updated successfully`,
        { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
      setShow(false)
    } catch (e) {
      toast.error(e || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    } finally {
      setLoading(false)
    }
  }
  //  TODO: inline income and expenses
  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      onOpened={() => reset(defaultValues)}
      className='modal-dialog-centered modal-mg'
      modalClassName="modal-dialog-backdrop"
    >
      <ModalHeader className="bg-transparent" toggle={() => setShow(!show)}/>
      <ModalBody className="px-sm-5 mx-50 pb-5">
        <div className="text-center mb-2">
          <h1 className="mb-1">Edit ROI Cost Estimates</h1>
        </div>
        <Row tag="form" className="gy-1 pt-75 justify-content-center" onSubmit={handleSubmit(onSubmit)}>
          {/*<Col xs={6}>*/}
          {/*  <h3>Expenses</h3>*/}
          {/*  <Col xs={12}>*/}
          {/*    <Label className="form-label" for="chargeCost">Cost of Energy / Charging (1 kW)</Label>*/}
          {/*    <Controller*/}
          {/*      control={control}*/}
          {/*      name="chargeCost"*/}
          {/*      rules={{required: 'Please provide Charge cost'}}*/}
          {/*      render={({field}) => (*/}
          {/*        <Input {...field} value={field.value } type="number" id="chargeCost" invalid={!!errors.chargeCost} />*/}
          {/*      )}*/}
          {/*    />*/}
          {/*    {!!errors.chargeCost && <FormFeedback>{errors.chargeCost.message}</FormFeedback>}*/}
          {/*  </Col>*/}
          {/*  <Col xs={12}>*/}
          {/*    <Label className="form-label" for="maintenanceAdjuster">Cost Of Robot Maintenace (1 Month)</Label>*/}
          {/*    <Controller*/}
          {/*      control={control}*/}
          {/*      name="maintenanceAdjuster"*/}
          {/*      rules={{required: 'Please provide Maintenance Multiplier'}}*/}
          {/*      render={({field}) => (*/}
          {/*        <Input {...field} type="number" value={field.value } id="maintenanceAdjuster" invalid={!!errors.maintenanceAdjuster} />*/}
          {/*      )}*/}
          {/*    />*/}
          {/*    {!!errors.maintenanceAdjuster && <FormFeedback>{errors.maintenanceAdjuster.message}</FormFeedback>}*/}
          {/*  </Col>*/}
          {/*  <Col xs={12}>*/}
          {/*    <Label className="form-label" for="taskCost">Cost of Delivery (1 Hour)</Label>*/}
          {/*    <Controller*/}
          {/*      control={control}*/}
          {/*      name="taskCost"*/}
          {/*      rules={{required: 'Please provide const of Task'}}*/}
          {/*      render={({field}) => (*/}
          {/*        <Input {...field} type="number" value={field.value} id="taskCost" invalid={!!errors.taskCost} />*/}
          {/*      )}*/}
          {/*    />*/}
          {/*    {!!errors.taskCost && <FormFeedback>{errors.taskCost.message}</FormFeedback>}*/}
          {/*  </Col>*/}
          {/*</Col>*/}

          <Col xs={12}>
            <h3>Operator Costs</h3>
            <Col xs={12}>
              <Label className="form-label" for="taskProfit">Enter fully burdened hourly rate (1 Hour)</Label>
              <Controller
                control={control}
                name="taskProfit"
                rules={{required: 'Please estimate profit from completed tasks'}}
                render={({field}) => (
                  <Input {...field} type="number" value={field.value } id="taskProfit" invalid={!!errors.taskProfit} />
                )}
              />
              {!!errors.taskProfit && <FormFeedback>{errors.taskProfit.message}</FormFeedback>}
            </Col>
          </Col>
          <Col xs={12} className='text-center mt-2 pt-50'>
            <Button type='submit' className='me-1' color='primary'>
              {loading ? <Spinner size="sm"/> : 'Submit'}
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

export default CostEstimates
