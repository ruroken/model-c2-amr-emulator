// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
// ** React Imports
import { Fragment } from 'react'

// ** Dropdowns Imports
import UserDropdown from './UserDropdown'

// ** Third Party Components
import { FaHome } from 'react-icons/fa'
import { Link } from "react-router-dom"
import { useSelector, useDispatch } from 'react-redux'

const NavbarUser = props => {
  const currentUser = useSelector(state => state.auth?.userData)

  return (
      <Fragment>
          {currentUser.role !== 'admin' && (
              <Link to={`/company/${currentUser.company?._id}`} className='bookmark-wrapper d-flex align-items-center'>
                  <FaHome style={{color: 'white'}} size={25}/>
              </Link>
          )}

          {currentUser.role !== 'admin' && (
              <div className=' d-flex align-items-center ms-3'>
                  <span className="navbar-nav-welcome font-medium-5 navbar-brand">Quasi Cloud Connect<sup>&reg;</sup></span>
              </div>
          )}

          <ul className='nav navbar-nav align-items-center ms-auto'>
              <UserDropdown/>
          </ul>
      </Fragment>
  )
}
export default NavbarUser
