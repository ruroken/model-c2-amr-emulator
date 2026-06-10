// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {createSlice, createAsyncThunk} from '@reduxjs/toolkit'
import Robot from "../../../services/Robot"
import {canvasObjectType} from "../constants"
import axios from 'axios'

export const fetchMaps = createAsyncThunk('maps', async id => {
  const response = await new Robot(id).fetchMaps()
  return response.data
})

export const fetchMap = createAsyncThunk('mapData/map', async (params, { rejectWithValue }) => {
  const { robotId, mapId } = params

  const response = await new Robot(robotId).fetchMap({map: `/${mapId}`})
  return response.data
})

export const fetchZones = createAsyncThunk('zones/get', async (params) => {
  const { robotId, mapId } = params

  const res = await  new Robot(robotId).getZones({map: `/${mapId}`})
  return res.data
})

export const updateZones = createAsyncThunk('zones/update', async (data) => {
  const {robotId, mapId, zones, ...params} = data
  const response = await new Robot(robotId).updateZones({map: `${mapId}`, params: zones})
  return response.data
})

export const loadWaypoints = createAsyncThunk('mapview/waypoints', async id => {
  const response = await new Robot(id).getWaypoints()
  return response.data
})

export const mapviewSlice = createSlice({
  name: 'mapview',
  initialState: {
    data: null,
    loading: false,
    maps: [],
    total: 0
  },
  // reducers: {
  //   clearSelection: (state) => {
  //     state.selectedTaskType = null
  //   }
  // },
  extraReducers: builder => {
    builder
      .addCase(fetchMaps.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchMaps.fulfilled, (state, action) => {
        state.loading = false
        state.maps = action.payload
      })
      .addCase(fetchMaps.rejected, (state) => {
        state.loading = false
        state.maps = []
      })

      .addCase(fetchMap.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchMap.fulfilled, (state, action) => {
        state.loading = false
        const payload = action.payload

        payload.currentObject.zones = payload.currentObject.zones.map(zone => {
          return zone.type === canvasObjectType.RAMP ? ({...zone, type: canvasObjectType.SLOPE, options: {slopeAngle: 0}}) : zone
        })

        state.data = payload
      })
      .addCase(fetchMap.rejected, (state) => {
        state.loading = false
        state.data = null
      })

      // .addCase(fetchZones.pending, (state) => {
      //   state.loading = true
      // })
      // .addCase(fetchZones.fulfilled, (state, action) => {
      //   state.loading = false
      //   state.data = {...state.data, currentObject: {...state.data.currentObject, zones: action.payload}}
      // })
      // .addCase(fetchZones.rejected, (state) => {
      //   state.loading = false
      //   state.data = {...state.data, currentObject: {...state.data.currentObject, zones: []}}
      // })

      .addCase(updateZones.pending, (state) => {
        state.loading = true
      })
      .addCase(updateZones.fulfilled, (state, action) => {
        state.loading = false
        state.data = {...state.data, currentObject: {...state.data.currentObject, zones: action.payload}}
      })
      .addCase(updateZones.rejected, (state) => {
        state.loading = false
        state.data = {...state.data, currentObject: {...state.data.currentObject, zones: []}}
      })

        .addCase(loadWaypoints.pending, (state) => {
          state.loading = true
        })
        .addCase(loadWaypoints.fulfilled, (state, action) => {
          state.loading = false
          state.waypoints = action.payload
        })
        .addCase(loadWaypoints.rejected, (state) => {
          state.loading = false
          state.data = null
        })
  }
})
export const {
} = mapviewSlice.actions

export default mapviewSlice.reducer
