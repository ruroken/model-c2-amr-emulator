// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect} from 'react'
import { useParams } from 'react-router-dom'

import { Row, Col, Alert, CardTitle } from 'reactstrap'

import { loadEnvironment, clearSelection as envClearSelection } from '../store'
import { useSelector, useDispatch } from 'react-redux'

import EnvInfo from './EnvInfo'
import WorkspaceList from './WorkspaceList'
import StationsList from "../../chargingStation/list"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import RobotList from "../../robot/list"
import TasksList from "../../task/list"
import {isViewOnly} from "../../../utility/Utils"

// ** Styles
import '@styles/base/pages/app-invoice.scss'
import {loadCompany, clearSelection as companyClearSelection} from "../../company/store"


const EnvironmentView = () => {
  const { id } = useParams()

  const storeEnv = useSelector(state => state.environments)
  const dispatch = useDispatch()
  const storeCompany = useSelector(state => state.companies)
    const [hasRobots, setHasRobots] = useState(true)
    
  useEffect(() => {
    dispatch(loadEnvironment(id))
    return (() => {
        dispatch(envClearSelection())
    })
  }, [dispatch])

  useEffect(() => {
        if (storeEnv.selectedEnvironment?.company?._id) {
            dispatch(loadCompany(storeEnv.selectedEnvironment.company._id))
        }
    return (() => {
        dispatch(companyClearSelection())
    })
  }, [storeEnv.selectedEnvironment?.company])


    useEffect(() => {
        setHasRobots(storeCompany.selectedCompany?.hasRobots)
    }, [storeCompany.selectedCompany])

  const env = storeEnv.selectedEnvironment
  return storeEnv.loading ? <LoadingSpinner /> : !env ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Environment</h4>
      <div className='alert-body'>
        Environment with id: {id} can not be loaded.
      </div>
    </Alert>
  ) : (
    <div>
      <CardTitle tag='h4'>Environments &rarr; {env.name}</CardTitle>
      <Row>
        <Col xs='6'>
          <EnvInfo store={storeEnv} />
        </Col>
        <Col xs={12}>
            {hasRobots && (
                <WorkspaceList environment={env} />
            )}
        </Col>
        <Col>
            {hasRobots && (
                <StationsList envId={id}/>
            )}
        </Col>
      </Row>
      <Row>
        <RobotList envId={id}/>
      </Row>
      <Row>
          {hasRobots && (
              <TasksList envId={id} companyId={env.company?._id} envName={env.name}/>
          )}
      </Row>
    </div>
  )
}

export default EnvironmentView
