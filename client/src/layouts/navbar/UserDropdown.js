// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
// ** React Imports
import { Link, useHistory } from 'react-router-dom'
import { useState, useEffect } from 'react'

// ** Custom Components
import Avatar from '@components/avatar'

// ** Utils
import { isUserLoggedIn, getUserData } from '@utils'

// ** Store & Actions
import {useDispatch, useSelector} from 'react-redux'
import { handleLogout } from '@store/authentication'
import useJwt from '@src/auth/jwt/useJwt'
import AboutCloudConnect from '../navbar/AboutCloudConnect'
import { SettingModal } from "../../views/components/settings"
import CostEstimates from "../../views/company/components/CostEstimates"

// ** Third Party Components
import { User, Mail, CheckSquare, MessageSquare, Settings, CreditCard, HelpCircle, Info, Power, DollarSign } from 'react-feather'

// ** Reactstrap Imports
import { UncontrolledDropdown, DropdownMenu, DropdownToggle, DropdownItem } from 'reactstrap'

// ** Default Avatar Image
import defaultAvatar from '@src/assets/images/avatars/avatar-blank.png'

const UserDropdown = () => {
  const [showModal, setShowModal] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showEstimates, setShowEstimates] = useState(false)

  // ** Store Vars
  const store = useSelector(state => state.companies)
  const selectedCompany = store?.selectedCompany
  const dispatch = useDispatch()
  // ** State
  const [userData, setUserData] = useState(null)
  const history = useHistory()

  //** ComponentDidMount
  useEffect(() => {
    if (isUserLoggedIn() !== null) {
      setUserData(getUserData())
    }
  }, [])

  const handleShowAbout = () => {
    setShowModal(true)
  }

  const onLogout = () => {
    useJwt
      .logout({})
      .then(() => {
        dispatch(handleLogout())
        history.push("/login")
      })
      .catch(err => console.error(err))
  }

  //** Vars
  const userAvatar = (userData && userData.avatar) || defaultAvatar

  return (
    <UncontrolledDropdown tag='li' className='dropdown-user nav-item'>
      <DropdownToggle href='/' tag='a' className='nav-link dropdown-user-link' onClick={e => e.preventDefault()}>
        <div className='user-nav d-sm-flex d-none'>
          <span className='user-name fw-bold'>{(userData && (userData['fullname'] || userData['username'])) || 'John Doe'}</span>
          <span className='user-status'>{(userData && userData.role) || 'Admin'}</span>
        </div>
        <Avatar img={userAvatar} imgHeight='40' imgWidth='40' status='online' />
      </DropdownToggle>
      <DropdownMenu end>
        <DropdownItem tag='a' onClick={() => handleShowAbout()}>
          <Info size={14} className='me-75' />
          <span className='align-middle'>About</span>
        </DropdownItem>
        <DropdownItem divider />
        {userData && 
        <DropdownItem className='w-100' onClick={() => history.push(`/user/${userData._id}`)}>
          <User size={14} className='me-75' />
          <span className='align-middle'>Profile</span>
        </DropdownItem> }
        {userData?.role === 'user' &&
            <DropdownItem className='w-100' onClick={() => setShowEstimates(true)}>
              <DollarSign size={14} className='me-75' />
              <span className='align-middle'>ROI Estimates</span>
            </DropdownItem>
        }
        <DropdownItem onClick={() => setShowSettings(true)}>
          <Settings size={14} className='me-75' />
          <span className='align-middle'>Settings</span>
        </DropdownItem>
        <DropdownItem divider />
        {/* <DropdownItem tag={Link} to='/login' onClick={() => onLogout()}> */}
        <DropdownItem tag='a' href='#' onClick={() => onLogout()}>
          <Power size={14} className='me-75' />
          <span className='align-middle'>Logout</span>
        </DropdownItem>
      </DropdownMenu>
      <AboutCloudConnect show={showModal} setShow={setShowModal}  />
      <SettingModal show={showSettings} setShow={setShowSettings} />
      {userData?.role === 'user' &&
          <CostEstimates show={showEstimates} setShow={setShowEstimates} company={selectedCompany}/>
      }
    </UncontrolledDropdown>
  )
}

export default UserDropdown
