// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {createSlice, createAsyncThunk, isAnyOf} from '@reduxjs/toolkit'

import Robot from '../../../services/Robot'
import Company from '../../../services/Company'
import Environment from "../../../services/Environment"

export const robotsList = createAsyncThunk('robots/list', async params => {
  const {companyId, envId, ...query} = params
  const srv = companyId ? new Company(companyId) : envId ? new Environment(envId) : Robot
  const response = await srv.robots({params: query})
  return {
    params,
    data: response.data.robots,
    total: response.data.total
  }
})

export const loadRobot = createAsyncThunk('robots/load', async id => {
  const response = await new Robot(id).get()
  return response.data
})

export const createRobot = createAsyncThunk('robots/create', async (robot, { dispatch, getState, rejectWithValue }) => {
  try {
    const res = await Robot.create(robot)
    await dispatch(robotsList(getState().robots.params))
    return res.data
  } catch (err) {
    console.error('createRobot error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const updateRobot = createAsyncThunk('robots/update', async (robot, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, ...params} = robot
    const res = await new Robot(robotId).update(params)
    await dispatch(robotsList(getState().robots.params))
    return res.data
  } catch (err) {
    console.error('updateRobot error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const updateRobotPortal = createAsyncThunk('robots/portal', async (robot, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, ...params} = robot
    const res = await new Robot().updateRobotPortal({robotId, params})
    return res.data
  } catch (err) {
    console.error('updateRobot error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const getTasksPoints = createAsyncThunk('robots/tasksPoints', async id => {
  const response = await new Robot(id).tasksPoints({ id })
  return response.data
})

export const loadRoutes = createAsyncThunk('routes', async id => {
  const response = await new Robot(id).getRoutes()
  return response.data
})

export const updateRoutes = createAsyncThunk('routes/update', async (robot, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, ...params} = robot
    const response = await new Robot(robotId).updateRoutes(params)
    return response.data
  } catch (err) {
    console.error('updateRoutes error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const deleteRoute = createAsyncThunk(`routes/route/delete`, async (data, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, routeId} = data
    const response = await new Robot(robotId).deleteRoute({route: `/${routeId}`})
    return response.data
  } catch (err) {
    console.error('deleteRoute error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const loadWaypoints = createAsyncThunk('robots/waypoints', async id => {
  const response = await new Robot(id).getWaypoints()
  return response.data
})

export const updateWaypoint = createAsyncThunk(`routes/waypoints/update`, async (data, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, routeId, waypointId, waypoint} = data
    const response = await new Robot(robotId).updateWaypoint({route: `/${routeId}/waypoints/${waypointId}`, params: waypoint})
    return response.data
  } catch (err) {
    console.error('updateWaypoint error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const deleteWaypoint = createAsyncThunk(`routes/waypoints/delete`, async (data, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, routeId, waypointId} = data
    const response = await new Robot(robotId).deleteWaypoint({route: `/${routeId}/waypoints/${waypointId}`})
    return response.data
  } catch (err) {
    console.error('deleteWaypoint error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const getVoice = createAsyncThunk(`routes/waypoints/voice`, async (data, { dispatch, getState, rejectWithValue }) => {
  try {
    const {robotId, route, query} = data
    await new Robot(robotId).getVoice({route})
  } catch (err) {
    console.error('updateRoutes error:', err.response)
    return rejectWithValue(err.response?.data?.msg)
  }
})

export const robotsSlice = createSlice({
  name: 'robots',
  initialState: {
    data: [],
    total: 0,
    params: {},
    selectedRobot: null,
    loading: false,
    selectedLoading: false,
    editCreateLoading: false,
    dashboard: {
      tasks: {
        loading: false,
        data: null
      }
    }
  },
  reducers: {
    clearSelection: (state) => {
      state.selectedRobot = null
    }
  },
  extraReducers: builder => {
    builder
      .addCase(robotsList.fulfilled, (state, action) => {
        state.data = action.payload.data
        state.params = action.payload.params
        state.total = action.payload.total
        state.loading = false
      })
      .addCase(robotsList.pending, (state) => {
        state.loading = true
      })
      .addCase(robotsList.rejected, (state) => {
        state.loading = false
      })
      .addCase(loadRobot.fulfilled, (state, action) => {
         state.selectedRobot = action.payload
        state.selectedLoading = false
       })
      .addCase(loadRobot.pending, (state) => {
        state.selectedLoading = true
      })
      .addCase(loadRobot.rejected, (state) => {
        state.selectedLoading = false
      })
      .addCase(updateRobot.fulfilled, (state, action) => {
        state.selectedRobot = action.payload
      })
      .addCase(getTasksPoints.pending, (state) => {
        state.dashboard.tasks.loading = true
      })
      .addCase(getTasksPoints.fulfilled, (state, action) => {
        state.dashboard.tasks.data = action.payload
        state.dashboard.tasks.loading = false
      })
      .addCase(getTasksPoints.rejected, (state) => {
        state.dashboard.tasks.loading = false
      })
        .addCase(loadRoutes.pending, (state) => {
          state.selectedRobot = {...state.selectedRobot, routes: [] }
        })
        .addCase(loadRoutes.fulfilled, (state, action) => {
          const routes = action.payload.map((route) => {
            return {...route, waypoints: route.waypoints || []}
          })

          state.selectedRobot = {...state.selectedRobot, routes }
        })
        .addCase(loadRoutes.rejected, (state) => {
          state.selectedRobot = {...state.selectedRobot, routes: [] }
        })
        .addCase(updateRoutes.fulfilled, (state, action) => {
          state.selectedRobot = {...state.selectedRobot, routes: action.payload.routes }
        })
        .addCase(deleteRoute.fulfilled, (state, action) => {
          const routes = action.payload.map((route) => {
            return {...route, waypoints: route.waypoints || []}
          })

          state.selectedRobot = {...state.selectedRobot, routes }
        })
        .addCase(loadWaypoints.fulfilled, (state, action) => {
          state.selectedRobot = {...state.selectedRobot, waypoints: action.payload}
        })
        .addCase(updateWaypoint.fulfilled, (state, action) => {
          const routes = action.payload.map((route) => {
            return {...route, waypoints: route.waypoints || []}
          })

          state.selectedRobot = {...state.selectedRobot, routes }
        })
        .addCase(deleteWaypoint.fulfilled, (state, action) => {
          const routes = action.payload.map((route) => {
            return {...route, waypoints: route.waypoints || []}
          })

          state.selectedRobot = {...state.selectedRobot, routes }
        })
      .addMatcher(isAnyOf(
        updateRobot.pending,
        createRobot.pending,
          updateRoutes.pending,
          deleteRoute.pending,
          updateWaypoint.pending,
          deleteWaypoint.pending
      ), (state) => {
        state.editCreateLoading = true
      })
      .addMatcher(isAnyOf(
        updateRobot.fulfilled,
        updateRobot.rejected,
        createRobot.fulfilled,
        createRobot.rejected,
          updateRoutes.fulfilled,
          updateRoutes.rejected,
          deleteRoute.fulfilled,
          deleteRoute.rejected,
          updateWaypoint.fulfilled,
          updateWaypoint.rejected,
          deleteWaypoint.fulfilled,
          deleteWaypoint.rejected
      ), (state) => {
        state.editCreateLoading = false
      })
 }
})

export const {
  clearSelection
} = robotsSlice.actions

export default robotsSlice.reducer
