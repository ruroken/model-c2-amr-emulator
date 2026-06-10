// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {
  Row,
  Button,
  Col,
  Input,
  Label,
  Modal,
  ModalBody,
  ModalHeader, Spinner, FormFeedback
} from "reactstrap"
import {useForm, Controller} from "react-hook-form"
import {useDispatch, useSelector} from "react-redux"
import {Bounce, toast} from "react-toastify"

import {createTask} from "../../task/store"
import {SelectTaskTemplate} from "../../components"
import DOMPurify from "dompurify"


const AddTaskFromTemplate = ({show, setShow, taskTemplate, companyId}) => {
  const defaultValues = {
    itemId: taskTemplate?.item?._id,
    sourceId: taskTemplate?.source?._id,
    destinationId: taskTemplate?.destination?._id,
    ttypeId: taskTemplate?.type?._id,
    company: taskTemplate?.company?._id,
    priority: taskTemplate?.priority,
    comments: ''
  }
  const dispatch = useDispatch()
  const { editCreateLoading } = useSelector(state => state.tasks)

  const {
    reset,
    control,
    handleSubmit,
    formState: {errors}
  } = useForm({ defaultValues })

  const onSubmit = async (data) => {
    try {
      const params = !taskTemplate && data?.template ? {
        itemId: data.template.value?.item._id,
        sourceId: data.template.value?.source._id,
        destinationId: data.template.value?.destination._id,
        ttypeId: data.template.value?.type._id,
        company: data.template.value?.company._id,
        priority: data.template.value?.priority,
        comments: DOMPurify.sanitize(data?.comments)
      } : data
      
      const res = await dispatch(createTask(params))
      setShow(false)
      toast.success(`Task ${res.payload?.name || ''} created`, {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 2000,
        position: "top-center"
      })
    } catch (err) {
      toast.error(err || 'Error', {
        transition: Bounce,
        hideProgressBar: true,
        autoClose: 2000,
        position: "top-center"
      })
    }
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
      onOpened={() => reset(defaultValues)}
      onClosed={() => reset(defaultValues)}
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}/>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>New Task from Template</h1>
        </div>
        <Row tag="form" className='gy-1 pt-75' onSubmit={handleSubmit(onSubmit)}>
          {!taskTemplate && (
            <Col xs={12}>
              <Label className='form-label' for="template">Task Template</Label>
              <Controller
                control={control}
                name="template"
                rules={{ required: true }}
                render={({field}) => (
                  <SelectTaskTemplate
                    {...field}
                    id="template"
                    className='react-select'
                    classNamePrefix='select'
                    companyId={companyId}
                    wholeObject={true}
                    invalid={!!errors.template}
                  />
                )}
              />
              {!!errors?.template && <FormFeedback>Task Template is required </FormFeedback>}
            </Col>
          )}
          <Col xs={12}>
            <Label className='form-label' for="comments">Comments</Label>
            <Controller
              control={control}
              name="comments"
              render={({field}) => (
                <Input {...field} id="comments" rows={4} type="textarea"/>
              )}
            />
          </Col>
          <Col xs={12} className="text-center">
            <Button type="submit" color="primary" className='me-1'>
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

export default AddTaskFromTemplate
