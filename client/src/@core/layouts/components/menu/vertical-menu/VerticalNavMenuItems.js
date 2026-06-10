// ** Vertical Menu Components
import {Fragment, useState} from "react"
import VerticalNavMenuLink from './VerticalNavMenuLink'
import VerticalNavMenuGroup from './VerticalNavMenuGroup'
import VerticalNavMenuSectionHeader from './VerticalNavMenuSectionHeader'

// ** Utils
import {
  // canViewMenuItem,
  // canViewMenuGroup,
  resolveVerticalNavMenuItemComponent as resolveNavItemComponent
} from '@layouts/utils'
import ReportModal from "../../../../../views/report/components/ReportModal"
import SystemSettingsModal from "../../../../../views/systemsettings/components/SystemSettingsModal"
import {isViewOnly} from "../../../../../utility/Utils"

const VerticalMenuNavItems = props => {
  const [report, setReport] = useState('')
  const [showReport, setShowReport] = useState(false)
  const [showSystemSettingsModal, setShowSystemSettingsModal] = useState(false)
  // ** Components Object
  const Components = {
    VerticalNavMenuLink,
    VerticalNavMenuGroup,
    VerticalNavMenuSectionHeader
  }

  const handleReport = type => {
    setReport(type)
    setShowReport(true)
  }

  const handleSystemSettings = () => {
    setShowSystemSettingsModal(true)
  }

  // ** Render Nav Menu Items
  const RenderNavItems = props.items.map((item, index) => {
    const TagName = Components[resolveNavItemComponent(item)]
    if (item.children) {
      if (item.id === 'reports') {
        item.children.forEach(i => {
          i.onClick = handleReport
        })
      }

      if (item.id === 'settings') {
        item.children.map((child) => {
          if (child.id === 'system') {
            child.onClick = handleSystemSettings

            if (isViewOnly()) {
              return false
            }
          }
        })
      }

      return (
        <Fragment key={item.id}>
          <TagName item={item} index={index} {...props} />
          {item.id === 'reports' && <ReportModal type={report} setShow={setShowReport} show={showReport}/>}
          {item.id === 'settings' && <SystemSettingsModal setShow={setShowSystemSettingsModal} show={showSystemSettingsModal}/>}
        </Fragment>
      )
    }
    return <TagName key={item.id || item.header} item={item} {...props} />
  })

  return RenderNavItems
}

export default VerticalMenuNavItems
