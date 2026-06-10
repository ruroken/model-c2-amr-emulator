// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { lazy } from 'react'

// ** Document title
const TemplateTitle = 'Quasi Cloud Connect'

// ** Default Route
const DefaultRoute = '/companies'

// ** Merge Routes
const Routes = [
  {
    path: '/user/:id',
    component: lazy(() => import('../../views/user/view'))
  },
  {
    path: '/users',
    adminOnly: true,
    component: lazy(() => import('../../views/user/list'))
  },
  {
    path: '/companies',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/company/list'))
  },
  {
    path: '/company/:id',
    exact: true,
    component: lazy(() => import('../../views/company/view'))
  },
  {
    path: '/robots',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/robot/list'))
  },
  {
    path: '/robot-reassignments',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/robotReassignment/list'))
  },
  {
    path: '/robot/:robotId/mapview',
    component: lazy(() => import('../../views/mapview/view'))
  },
  {
    path: '/robot/:id/manualcontrol',
    component: lazy(() => import('../../views/robot/control'))
  },
  {
    path: '/robot/:id/environment',
    component: lazy(() => import('../../views/robot/environment'))
  },
  {
    path: '/robot/:id',
    component: lazy(() => import('../../views/robot/view'))
  },
  {
    path: '/environment/:envId/mapview',
    exact: true,
    component: lazy(() => import('../../views/mapview/view'))
  },
  {
    path: '/environment/:id',
    component: lazy(() => import('../../views/environment/view'))
  },
  {
    path: '/workspace/:wsId/mapview',
    exact: true,
    component: lazy(() => import('../../views/mapview/view'))
  },
  {
    path: '/workspace/:id',
    component: lazy(() => import('../../views/workspace/view'))
  },
  {
    path: '/task/:id',
    component: lazy(() => import('../../views/task/view'))
  },
  {
    path: '/login',
    component: lazy(() => import('../../views/Login')),
    layout: 'BlankLayout',
    meta: {
      authRoute: true
    }
  },
  {
    path: '/forgot-password',
    component: lazy(() => import('../../views/ForgotPassword')),
    layout: 'BlankLayout',
    meta: {
      authRoute: true
    }
  },
  {
    path: '/reset-password/:token',
    component: lazy(() => import('../../views/ResetPassword')),
    layout: 'BlankLayout',
    meta: {
      authRoute: true
    }
  },
  {
    path: '/error',
    component: lazy(() => import('../../views/Error')),
    layout: 'BlankLayout'
  },
  {
    path: '/item/:id',
    component: lazy(() => import('../../views/item/view'))
  },
  {
    path: '/tasktypes',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/tasktype/list'))
  },
  {
    path: '/robotmodels',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/robotmodels/list'))
  },
  {
    path: '/software-updates',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/software-updates/list'))
  },
  {
    path: '/serverlogs',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/serverlog/view'))
  },
  {
    path: '/tasks/:isAdvanced',
    exact: true,
    component: lazy(() => import('../../views/task/list'))
  },
  {
    path: '/tasks/list/:companyId',
    exact: true,
    component: lazy(() => import('../../views/task/list'))
  },
  {
    path: '/tasks/list/type/:status',
    exact: true,
    component: lazy(() => import('../../views/task/list'))
  },
  {
    path: '/tasktemplates/list/:companyId',
    exact: true,
    component: lazy(() => import('../../views/tasktemplate/list'))
  },
  {
    path: '/robots/list/:companyId',
    exact: true,
    component: lazy(() => import('../../views/robot/list'))
  },
  {
    path: '/items/list/:companyId',
    exact: true,
    component: lazy(() => import('../../views/item/list'))
  },
  {
    path: '/environments/list/:companyId',
    exact: true,
    component: lazy(() => import('../../views/environment/list'))
  },
  {
    path: '/workspaces/list/:companyId',
    exact: true,
    component: lazy(() => import('../../views/environment/view/WorkspaceList'))
  },
  {
    path: '/workspaces/list',
    exact: true,
    component: lazy(() => import('../../views/environment/view/WorkspaceList'))
  },
  {
    path: '/stations/list',
    exact: true,
    component: lazy(() => import('../../views/chargingStation/list'))
  },
  {
    path: '/stations/list/:envId',
    exact: true,
    component: lazy(() => import('../../views/chargingStation/list'))
  },
  {
    path: '/stations/:id',
    exact: true,
    component: lazy(() => import('../../views/chargingStation/view'))
  },
  {
    path: '/stations/:stationId/mapview',
    exact: true,
    component: lazy(() => import('../../views/mapview/view'))
  },
  {
    path: '/company/:companyId/stations',
    exact: true,
    component: lazy(() => import('../../views/chargingStation/list'))
  },
  {
    path: '/service/list',
    exact: true,
    component: lazy(() => import('../../views/serviceschedule/list'))
  },
  {
    path: '/service/:id',
    exact: true,
    component: lazy(() => import('../../views/serviceschedule/view'))
  },
  {
    path: '/charging-events',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/chargingEvent/list'))
  },
  {
    path: '/change-log',
    exact: true,
    component: lazy(() => import('../../views/changelog/list'))
  },
  {
    path: '/company/:id/history',
    exact: true,
    component: lazy(() => import('../../views/changelog/list'))
  },
  {
    path: '/company/:companyId/charging-events',
    exact: true,
    component: lazy(() => import('../../views/chargingEvent/list'))
  },
  {
    path: '/service-requests',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/serviceLog/list'))
  },
  {
    path: '/low-level-log',
    exact: true,
    component: lazy(() => import('../../views/audit/components/LowLevelList'))
  },
  {
    path: '/high-level-log',
    exact: true,
    component: lazy(() => import('../../views/audit/components/HighLevelList'))
  },
  {
    path: '/company/:companyId/service-requests',
    exact: true,
    component: lazy(() => import('../../views/serviceLog/list'))
  },
  {
    path: '/movement',
    exact: true,
    adminOnly: true,
    component: lazy(() => import('../../views/movement/list'))
  },
  {
    path: '/movement/:id',
    exact: true,
    component: lazy(() => import('../../views/movement/view'))
  },
  {
    path: '/movement/:movementId/mapView',
    exact: true,
    component: lazy(() => import('../../views/mapview/view'))
  },
  {
    path: '/company/:companyId/movement',
    exact: true,
    component: lazy(() => import('../../views/movement/list'))
  }
]

export { DefaultRoute, TemplateTitle, Routes }
