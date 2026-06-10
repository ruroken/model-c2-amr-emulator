// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import React, {useEffect, useState} from "react"
import {Link, useParams} from 'react-router-dom'
import {useDispatch, useSelector} from "react-redux"
import {
  CardTitle,
  Alert,
  Nav,
  NavItem,
  NavLink, Button
} from 'reactstrap'
import {fetchMap, fetchMaps} from "../store"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"
import { IoArrowBackOutline } from "react-icons/io5"
import { FaRobot } from 'react-icons/fa'
import MapTab from "./mapTab"

// ** Styles
import '@styles/base/pages/app-invoice.scss'
import {loadRobot} from "../../robot/store"

const MapView = () => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.mapview)
  const storeRobot = useSelector(state => state.robots.selectedRobot)
  const { robotId } = useParams()

  const [activeTab, setActiveTab] = useState(null)

  const getList = async () => {
    await dispatch(fetchMaps(robotId))

   await dispatch(loadRobot(robotId)).then((res) => {
     if (res.payload?.activeRobotMap) {
       dispatch(fetchMap({robotId, mapId: res.payload?.activeRobotMap}))

       setActiveTab({_id: res.payload?.activeRobotMap, name: store.maps.find((tab) => (tab._id === res.payload?.activeRobotMap))?.name || 'Default', isActive: true})
     } else {
       dispatch(fetchMap({robotId, mapId: res.payload[0]?._id}))

       setActiveTab(res.payload[0])
     }
   })
  }

  useEffect(() => {
    getList()
  }, [robotId])

  const handleTabChange = tab => {
    if (!activeTab.current || activeTab.current._id !== tab._id) {
      dispatch(fetchMap({robotId, mapId: tab._id}))
      setActiveTab(tab)
    }
  }

  return store.loading ? <LoadingSpinner /> : !store.loading && !store.data?.currentObject?.mapDescr ? (
    <Alert color='danger'>
      <h4 className='alert-heading'>Can not load map</h4>
      <div className='alert-body'>
        Map can not be loaded.
      </div>
    </Alert>
  ) : (
    <div>
      <div className="d-flex align-items-center mb-2 gap-1">
        <Link to={{pathname : `/robot/${robotId}`}}>
          <Button color="primary" size="sm" style={{padding: '5px'}}>
            <IoArrowBackOutline size={20}/>
          </Button>
        </Link>

        <CardTitle tag='h4' className="mb-0">Area Map &rarr; {store.data?.currentObject?.company?.name}</CardTitle>
      </div>

      <div className="d-flex flex-column align-items-start">
        <Nav tabs>
          {activeTab && store.maps.map((tab, index) => {
            const localTab = {...tab, isActive: tab._id === storeRobot?.activeRobotMap}

            return (
              (
                <NavItem key={`${localTab._id}-${index}`}>
                  <NavLink style={{alignItems: 'center', gap: '0'}} active={activeTab._id === tab._id} onClick={() => handleTabChange(localTab)}>
                    {localTab.name}

                    {localTab.isActive && (activeTab._id === tab._id ? (
                      <img src="/assets/map/robot-C2.svg" style={{position: 'relative', right: '-10px', height: '16px'}} alt="robot" />
                    ) : (
                      <img src="/assets/map/robot-C2-inactive.svg" style={{position: 'relative', right: '-10px', height: '16px'}} alt="robot" />
                    ))}
                  </NavLink>
                </NavItem>
              )
            )
          })}
        </Nav>

        {activeTab && (<MapTab tab={store.data} mapId={activeTab._id} isLoading={store.loading} withRobot={activeTab._id === storeRobot?.activeRobotMap}/>)}
      </div>
    </div>
  )
}

export default MapView
