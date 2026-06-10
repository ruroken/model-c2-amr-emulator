// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import { useHistory } from "react-router-dom"
import { useContextMenu, Menu, Item, animation } from "react-contexify"
import { Shield } from 'react-feather'
import {Button} from "reactstrap"

import "react-contexify/dist/ReactContexify.css"

const audits = ['Change', 'Charging', 'Service']

const compareTypeWithRoute = (type) => {
  // Continue for other audits
  switch (type) {
    case 'change':
      return 'history'
    case 'charging':
      return 'charging-events'
    case 'service':
      return 'service-requests'
    // case 'movement':
    //   return 'movement'
    default:
      return null
  }
}

const AuditPopup = ({companyId}) => {
  // const [audit, setAudit] = useState('')
  const history = useHistory()

  const { show, hideAll } = useContextMenu({id: 'audit_menu'})

  const selectAudit = ({event}, type) => {
    event.stopPropagation()
    //setAudit(type)
    //setShowAudit(true)
    hideAll()
    const link = compareTypeWithRoute(type)
    if (link) history.push(`/company/${companyId}/${link}`)
    // if (type === 'change') {
    //   history.push(`/company/${companyId}/history`)
    // }
  }

  return (
      <Button className='dash-audit d-flex align-items-center flex-column justify-content-center position-relative overflow-hidden' style={{width: 190, height: 73.5, padding: 14}}
              onClick={show}>
          <div className='d-flex align-items-center portal-button'>
              <Shield className="portal-button-icon" size={25}/>
              <div className="font-medium-1">
                  Audits
              </div>
          </div>
          <div className="font-medium-5 fw-bolder" style={{paddingBottom: 0}}>
              {audits.length}
          </div>
          <Menu id="audit_menu" animation={animation.fade} className="list-group p-0">
              {audits.map(audit => (
                  <Item
                      key={audit}
                      onClick={(e) => selectAudit(e, audit.toLowerCase())}
                      className={`list-group-item react-contexify__item--disabled report-list-hover opacity-100 h-100 ${audit === 'Charging' ? 'dashboard-menu-item-disabled' : ''}`}
                      disabled={audit === 'Charging'}
                  >
                      <div className="cursor-pointer h-100 w-100">
                          {audit} Log
                      </div>
                  </Item>
              ))}
          </Menu>
      </Button>
  )
}

export default AuditPopup
