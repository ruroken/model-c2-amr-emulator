// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {useState, useEffect} from 'react'
import { useParams, Link } from 'react-router-dom'

import { CardTitle, Row, Col, Alert } from 'reactstrap'

import { loadWorkspace, clearSelection } from '../store'
import { useSelector, useDispatch } from 'react-redux'

import WorkspaceInfo from './WorkspaceInfo'
import TasksList from "../../task/list"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"

// ** Styles
import '@styles/base/pages/app-invoice.scss'


const WorkspaceView = () => {
  const { id } = useParams()

  const store = useSelector(state => state.workspaces)
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(loadWorkspace(id))
    return (() => dispatch(clearSelection()))
  }, [dispatch])

  const ws = store.selectedWorkspace
  return store.loading ? <LoadingSpinner /> : !ws ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load Workspace</h4>
      <div className='alert-body'>
        Workspace with id: {id} can not be loaded.
      </div>
    </Alert>
  ) : (
    <div>
      <CardTitle tag='h4'>Workspaces &rarr; {ws.name}</CardTitle>
      <Row>
        <Col xs='6'>
          <WorkspaceInfo store={store} />
        </Col>
        <Col xs="12">
          <TasksList wsId={id} companyId={ws.company} envId={ws.environment?._id} envName={ws.environment?.name}/>
        </Col>
      </Row>
    </div>
  )
}

export default WorkspaceView
