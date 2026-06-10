// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {BaseService} from './index'
import axios from "axios"

export default class ServiceRequest extends BaseService {
  static collection = 'service-requests'

  list(params) {
    return axios.get(this.constructUrl(''), {params})
  }

  create(params) {
    return axios.post(this.constructUrl(''), params)
  }

  static getServiceRequests(params) {
    return this.list({params})
  }

  static createRequest(params) {
    return this.create({...params})
  }

  updateRequest(params) {
    return axios.patch(this.constructUrl(''), params)
  }

  deleteRequest(params) {
    return axios.delete(this.constructUrl(''), params)
  }
}
