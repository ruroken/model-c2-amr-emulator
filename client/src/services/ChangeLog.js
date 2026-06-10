// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {BaseService} from "./index"

export default class ChangeLog extends BaseService {
  static collection = 'history'

  static getAllHistory(params) {
    return this.list({ params })
  }
}
