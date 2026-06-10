import {useEffect, useState} from "react"
import {Card, CardHeader, CardTitle, Button, Col, Row, CardFooter, Toast, ToastHeader, ToastBody} from "reactstrap"
import CompanyHeader from "./CompanyHeader"

import TasksDash from "../TasksDash/TasksDash"
import TimeDash from "../TimeDash"
import UtilityDash from "../UtilityDash"
import ChargingDash from "../ChargingDash"
import AddTaskFromTemplate from "../../tasktemplate/components/AddTaskFromTemplate"

import themeConfig from '@configs/themeConfig'
import SystemSettings from "../../../services/SystemSettings"
import WeeklyTasksDash from "../TasksDash/WeeklyTasksDash"
import CostDash from "../RevenueDash"
import ChargingBatteryDash from "../ChargingDash/ChargingBatteryDash"
import {useSelector} from "react-redux"


export const CompanyDash = ({companyId, companyInfo = null}) => {
  const [showFromTemplate, setShowFromTemplate] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [toast, setToast] = useState('')
  const store = useSelector(state => state.companies)
  const hasRobots = store?.selectedCompany?.hasRobots
  const hasCarts = store?.selectedCompany?.hasCarts

  const closeSystemToast = () => {
    setShowToast(!showToast)
    localStorage.setItem('showSystemMessageAgain', JSON.stringify(false))
  }

  const getSystemMessage = async () => {
    try {
      const res = await new SystemSettings().getSettings()
      setShowToast(res.data.showLoginMessage && JSON.parse(localStorage.getItem('showSystemMessageAgain')))
      setToast(res.data.loginMessage)

    } catch (err) {
      console.log(err)
    }
  }

  useEffect(() => {
    getSystemMessage()
  }, [])

  return (
    <>
    {hasRobots && (
        <Card className='overflow-hidden mb-2'>
          <CardHeader className="ms-auto">

            <Button color='primary'  onClick={() => setShowFromTemplate(true)}>
              New Task from Template
            </Button>
          </CardHeader>
      </Card>
    )}
      <div className="bg-primary rounded">
        <Toast className="w-100 toast-item" icon="primary" isOpen={showToast}>
          <ToastHeader toggle={closeSystemToast} />
          <ToastBody>
            <div dangerouslySetInnerHTML={{ __html: toast }} />
          </ToastBody>
        </Toast>
      </div>
      <Row className="d-flex">
        <Col xs={4}>
          {companyInfo}
        </Col>
        
        <Col xs={8}>
          <CompanyHeader hasRobots={hasRobots} hasCarts={hasCarts} companyId={companyId}/>
        </Col>
      </Row>
      <AddTaskFromTemplate companyId={companyId} show={showFromTemplate} setShow={setShowFromTemplate} />
      <CostDash companyId={companyId} />
      {hasRobots && (<TasksDash companyId={companyId} />)}
      {hasRobots && (<WeeklyTasksDash companyId={companyId}/>)}
      {/*<TimeDash companyId={companyId} />*/}
      <UtilityDash companyId={companyId} />
      {/*<ChargingDash companyId={companyId} />*/}
      {/*<ChargingBatteryDash companyId={companyId}/>*/}

      <CardFooter><div className='d-flex justify-content-between'>
        <p className='clearfix mb-0'>Copyright &copy; 2017-2025 <a href="https://quasi.ai" target="_blank">Quasi Robotics, Inc.</a> All Rights Reserved.</p>

        <div>
          <a className='mx-2' href='/assets/files/tou.html' target='_blank' rel='noopener noreferrer'>
            Terms of Use
          </a>
          <a href='/assets/files/privacy.html' target='_blank' rel='noopener noreferrer'>
            Privacy Policy
          </a>
        </div>
      </div></CardFooter>
    </>
  )
}
