// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {BaseService} from "./index"

export default class ChargingEvent extends BaseService {
  static collection = 'chargingEvent'

  static chargingEvents(params) {
    return this.list({params})
  }

}
