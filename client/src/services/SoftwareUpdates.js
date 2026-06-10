// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {BaseService} from './index'
import axios from "axios"

export default class SoftwareUpdates extends BaseService {
  static collection = 'software-updates'

  static list(params) {
    const config = this.constructConfig(params)
    return axios.get(this.constructUrl(), config)
  }

  delete(params) {
    return axios.delete(this.constructUrl(), params)
  }
}
