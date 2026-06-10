// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect} from 'react'
import {useParams, Link} from 'react-router-dom'

import {loadCompany, clearSelection} from '../store'
import {useSelector, useDispatch} from 'react-redux'

import {CardTitle, Row, Col, Alert} from 'reactstrap'
import CompanyInfo from './CompanyInfo'
import CompanyUsers from './CompanyUsers'
import CompanyRobots from './CompanyRobots'
import EnvList from '../../environment/list'
import ItemsList from '../../item/list'
import TasksList from '../../task/list'
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import {CompanyDash} from "../../dashboard/company"

// ** Styles
import '@styles/base/pages/app-invoice.scss'

const CompanyView = () => {
  const {id} = useParams()

  const store = useSelector(state => state.companies)
  const {userData} = useSelector(state => state.auth)
  const dispatch = useDispatch()

  const hasRobots = store?.selectedCompany?.hasRobots

  useEffect(() => {
    dispatch(loadCompany(id))
    return (() => dispatch(clearSelection()))
  }, [dispatch, id])

  return store.selectedLoading ? <LoadingSpinner/> : !store.selectedCompany ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load company</h4>
      <div className='alert-body'>
        Company with id: {id} can not be loaded. Check list of all Companies: <Link to='/companies'>Company List</Link>
      </div>
    </Alert>
  ) : (
    <div>
      {userData?.role === 'admin' ? (
        <>
          <CardTitle tag='h4'>Companies &rarr; {store.selectedCompany.name}</CardTitle>
          <Row>
            <Col xs='4'>
              <CompanyInfo store={store}/>
            </Col>
            <Col >
              <EnvList companyId={store.selectedCompany._id} />
              {hasRobots && (
                  <ItemsList companyId={store.selectedCompany._id} />
              )}
            </Col>
          </Row>
          <Row>
            <Col>
              <CompanyRobots company={store.selectedCompany}/>
            </Col>
          </Row>
          <Row>
            <Col>
              {hasRobots && (
                  <TasksList companyId={store.selectedCompany._id}/>
              )}
            </Col>
          </Row>
          <Row>
            <Col>
              <CompanyUsers company={store.selectedCompany}/>
            </Col>
          </Row>
        </>
      ) : <CompanyDash companyId={id} companyInfo={<CompanyInfo store={store}/>} />}
    </div>
  )
}

export default CompanyView
