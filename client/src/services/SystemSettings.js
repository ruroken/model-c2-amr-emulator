
// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import axios from 'axios'

import {BaseService} from './index'

export default class SystemSettings extends BaseService {
  static collection = 'system-settings'

  getSettings(params) {
    return axios.get(this.constructUrl(''), params)
  }

  static getSettingsOptions(params) {
    return axios.get(this.constructUrl(['options']), params)
  }

  setSettings(params) {
    return axios.patch(this.constructUrl(''), params)
  }

  setNotificationSettings(params) {
    return axios.patch(this.constructUrl(['settings', 'notification']), params)
  }

}
