// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { BaseService } from './index'
import axios from "axios"

export default class Snapshot extends BaseService {
  static collection = 'snapshot'

  getImage(params) {
    return axios.get(this.constructUrl('image'), params)
  }
}
