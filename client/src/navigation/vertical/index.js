// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { Shuffle, Map, Users, MapPin, Box, Shield, BatteryCharging } from 'react-feather'
import { FaWhmcs, FaRegClock, FaRegFile, FaTerminal, FaRegFolder, FaRobot, FaSitemap, FaBuilding, FaChargingStation, FaShareAlt, FaShareAltSquare, FaSlideshare, FaExchangeAlt } from 'react-icons/fa'
import { GiMovementSensor } from "react-icons/gi"
import { GrCloudSoftware } from "react-icons/gr"

export default [
  {id: 'companies', title: 'Companies', icon: <FaBuilding size={20} />, navLink: '/companies'},
  {id: 'environments', title: 'Environments', icon: <Map size={20}/>, navLink: '/environments/list/all'},
  {id: 'workspaces', title: 'Workspaces', icon: <MapPin size={20}/>, navLink: '/workspaces/list'},
  {id: 'charging', title: 'Charging Stations', icon: <FaChargingStation size={20}/>, navLink: '/stations/list'},
  {id: 'robots', title: 'Robots', icon: <FaRobot size={20} />, navLink: '/robots'},
  {id: 'robot-reassignments', title: 'Reassignments', icon: <FaExchangeAlt size={20} />, navLink: '/robot-reassignments'},
  {id: 'movements', title: 'Movements Log', icon: <GiMovementSensor size={20} />, navLink: '/movement'},
  {id: 'service', title: 'Service Log', icon: <Shield size={20} />, navLink: '/service-requests'},
  {id: 'task-templates', title: 'Task Templates', icon: <FaShareAltSquare size={20} />, navLink: '/tasktemplates/list/all'},
  {id: 'all-tasks', title: 'All Tasks', icon: <FaShareAlt size={20} />, navLink: '/tasks/true'},
  {
    id: 'tasks',
    title: 'Tasks',
    icon: <FaRegFolder size={20} />,
    children: [

      {id: 'pending', title: 'Pending', icon: <Shuffle size={20}/>, navLink: '/tasks/list/type/pending'},
      {id: 'assigned', title: 'Assigned', icon: <Shuffle size={20} />, navLink: '/tasks/list/type/assigned'},
      {id: 'in-progress', title: 'In Progress', icon: <Shuffle size={20} />, navLink: '/tasks/list/type/in-progress'},
      {id: 'completed', title: 'Completed', icon: <Shuffle size={20} />, navLink: '/tasks/list/type/completed'},
      {id: 'canceled', title: 'Canceled', icon: <Shuffle size={20} />, navLink: '/tasks/list/type/canceled'},
      {id: 'failed', title: 'Failed', icon: <Shuffle size={20} />, navLink: '/tasks/list/type/failed'}
    ]
  },
  {
    id: 'audits',
    title: 'Audits',
    icon: <FaRegFolder size={20} />,
    children: [
      {id: 'high-level', title: 'High-Level Log', icon: <Shield size={20} />, navLink: '/high-level-log'},
      {id: 'low-level', title: 'Low-Level Log', icon: <Shield size={20}/>, navLink: '/low-level-log'},
      {id: 'changes', title: 'Change Log', icon: <Shield size={20} />, navLink: '/change-log'},
      {id: 'charging', title: 'Charging Log', icon: <Shield size={20} />, navLink: '/charging-events'}
    ]
  },
  {
    id: 'reports',
    title: 'Reports',
    icon: <FaRegFolder size={20} />,
    children: [
      {id: 'tasks-report', title: 'Tasks Report', icon: <FaRegFile size={20} />, navLink: '#', report: 'task' },
      {id: 'movements-report', title: 'Movements Report', icon: <FaRegFile size={20} />, navLink: '#', report: 'movement'},
      {id: 'charging-report', title: 'Charging Report', icon: <FaRegFile size={20} />, navLink: '#', report: 'charging'},
      {id: 'productivity-report', title: 'Productivity Report', icon: <FaRegFile size={20} />, navLink: '#', report: 'productivity'},
      {id: 'service-report', title: 'Maintenance Report', icon: <FaRegFile size={20} />, navLink: '#', report: 'service'},
      {id: 'accounting-report', title: 'Accounting Report', icon: <FaRegFile size={20} />, navLink: '#', report: 'accounting'}
    ]
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: <FaRegFolder size={20} />,
    children: [
      {id: 'users', title: 'Users', icon: <Users size={20} />, navLink: '/users'},
      {id: 'items', title: 'Items', icon: <Box size={20}/>, navLink: '/items/list/all'},
      {id: 'robotmodels', title: 'Robot Models', icon: <FaSlideshare size={20} />, navLink: '/robotmodels'},
      {id: 'software-updates', title: 'Software Updates', icon: <GrCloudSoftware size={20} />, navLink: '/software-updates'},
      {id: 'tasktypes', title: 'Task Types', icon: <FaSitemap size={20} />, navLink: '/tasktypes'},
      {id: 'schedule', title: 'Service Schedule', icon: <FaRegClock size={20} />, navLink: '/service/list'},
      {id: 'console', title: 'Server Console Log', icon: <FaTerminal size={20} />, navLink: '/serverlogs'},
      {id: 'system', title: 'System Settings', icon: <FaWhmcs size={20} />, navLink: '#', hideForViewOnly: true}
    ]
  }
]
