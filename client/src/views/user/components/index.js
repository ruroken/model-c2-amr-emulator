// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { Link } from 'react-router-dom'
import Avatar from '@components/avatar'
import { User, Slack } from 'react-feather'
import { isViewOnly } from "../../../utility/Utils"

// ** Third Party Components
import { FaEye } from 'react-icons/fa'

export const renderAvatar = row => {
  const stateNum = Math.floor(Math.random() * 6),
    states = ['light-success', 'light-danger', 'light-warning', 'light-info', 'light-primary', 'light-secondary'],
    color = states[stateNum]

  if (row.avatar?.length) {
     return <Avatar className='me-1' img={row.avatar} width='32' height='32' />
   } else {
    return <Avatar color={color || 'primary'} className='me-1' content={row.fullname || 'John Doe'} initials />
   }
}

export const RenderUser = ({row, noLink}) => {
  const uname = (row) => {
    return (
    <div className='d-flex flex-column'>
      <span className={`fw-bolder ${row.disabled ? 'text-decoration-line-through text-muted' : ''}`}>{row.fullname}</span>
      <small className='text-truncate text-muted mb-0'>{row.username}</small>
    </div>
    )
  }
  return (
    <div className='d-flex justify-content-left align-items-center'>
      {renderAvatar(row)}
      {noLink ? uname(row) : <Link to={`/user/${row._id}`}>{uname(row)}</Link>  }
    </div>
  )
}
// ** Renders Role Columns
export const RenderRole = ({role}) => {
  const roleObj = {
    user: {
      class: 'text-primary',
      icon: User
    },
    admin: {
      class: 'text-danger',
      icon: Slack
    }
  }

  const Icon = roleObj[role] ? roleObj[role].icon : User

  return (
    <span className='text-truncate text-capitalize align-middle'>
      <Icon size={18} className={`${roleObj[role] ? roleObj[role].class : ''} me-50`} />
      {role}
    </span>
  )
}

export const roleOptions = [
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' }
]

export const defaultColumns = [
  {
    name: 'User',
    sortable: true,
    sortName: 'username',
    minWidth: '300px',
    //selector: row => row.username
    cell: row => <RenderUser row={row}/>
  }, {
    name: 'email',
    sortable: true,
    sortName: 'email',
    selector: row => row.email
  }, {
    name: 'Role',
    minWidth: '172px',
    sortable: true,
    sortName: 'role',
//    sortable: true,
//    sortField: 'role',
    selector: row => row.role,
    cell: row => (
    <>
    <RenderRole role={row.role} />
    {isViewOnly(row) && (
      <FaEye size={16} className="ms-50" title="View Only" style={{ color: '#888', verticalAlign: 'right' }} />
    )}
    </>
    )  
  }
]

