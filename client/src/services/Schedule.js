// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {BaseService} from './index'
import axios from "axios"

export default class Schedule extends BaseService {
  static collection = 'service-schedule'

  static list(params) {
    return axios.get(this.constructUrl('list'), params)
  }

  delete(params) {
    return axios.delete(this.constructUrl(), params)
  }
}
