// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useState} from "react"
import {
  Modal,
  ModalBody,
  ModalHeader,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane
} from "reactstrap"

import NotificationSettingsTab from "./NotificationTab"
import GeneralSettingsTab from "./GeneralTab"

export const SettingModal = ({show, setShow}) => {
  const [activeTab, setActiveTab] = useState('general')

  const handleTabChange = tab => {
    if (activeTab !== tab) setActiveTab(tab)
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      modalClassName="modal-dialog-backdrop"
      isOpen={show}
      toggle={() => setShow(!show)}
      className='modal-dialog-centered modal-lg'
    >
      <ModalHeader className='bg-transparent' toggle={() => setShow(!show)}/>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        {/*<Nav tabs>*/}
        {/*  <NavItem>*/}
        {/*    <NavLink active={activeTab === 'general'} onClick={() => handleTabChange('general')}>*/}
        {/*    General*/}
        {/*    </NavLink>*/}
        {/*  </NavItem>*/}
        {/*  <NavItem>*/}
        {/*    <NavLink active={activeTab === 'notification'} onClick={() => handleTabChange('notification')}>*/}
        {/*    Notifications*/}
        {/*    </NavLink>*/}
        {/*  </NavItem>*/}
        {/*</Nav>*/}
        <TabContent activeTab={activeTab}>
          <TabPane tabId="general">
            <GeneralSettingsTab setShow={setShow} />
          </TabPane>
          {/*<TabPane tabId="notification">*/}
          {/*  <NotificationSettingsTab setShow={setShow} />*/}
          {/*</TabPane>*/}
        </TabContent>
      </ModalBody>
    </Modal>
  )
}

export default SettingModal
