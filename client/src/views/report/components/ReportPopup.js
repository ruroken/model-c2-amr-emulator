// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import { useContextMenu, Menu, Item, animation } from "react-contexify"
import { FaRegFile } from "react-icons/fa"
import {Button} from "reactstrap"

import ReportModal from "./ReportModal"

import "react-contexify/dist/ReactContexify.css"


const ReportPopup = ({hasRobots}) => {
  const [report, setReport] = useState('')
  const [showReport, setShowReport] = useState(false)

    const reports = hasRobots ? ['Task', 'Charging', 'Movement', 'Productivity', 'Maintenance', 'Accounting'] : ['Charging', 'Movement', 'Maintenance']

  const { show, hideAll } = useContextMenu({id: 'report_menu'})

  const selectReport = ({event}, type) => {
    event.stopPropagation()
    setReport(type)
    setShowReport(true)
    hideAll()
  }

  return (
      <Button className='dash-report d-flex align-items-center flex-column justify-content-center position-relative overflow-hidden'
              style={{width: 190, height: 73.5, padding: 14}}
              onClick={show}
      >
          <div className='d-flex align-items-center portal-button'>
              <FaRegFile className="portal-button-icon" size={25}/>
              <div className="font-medium-1">
                  Reports
              </div>
          </div>
          <div className="font-medium-5 fw-bolder" style={{paddingBottom: 0}}>
              {reports.length}
          </div>
          <Menu id="report_menu" animation={animation.fade} className="list-group p-0">
              {reports.map(report => (
                  <Item
                      key={report}
                      onClick={(e) => selectReport(e, report.toLowerCase())}
                      className={`list-group-item react-contexify__item--disabled report-list-hover opacity-100 h-100 ${report === 'Charging' ? 'dashboard-menu-item-disabled' : ''}`}
                      disabled={report === 'Charging'}
                  >
                      <div className="cursor-pointer h-100 w-100">
                          {report} Report
                      </div>
                  </Item>
              ))}
          </Menu>
          <ReportModal show={showReport} setShow={setShowReport} type={report}/>
      </Button>
  )
}

export default ReportPopup
