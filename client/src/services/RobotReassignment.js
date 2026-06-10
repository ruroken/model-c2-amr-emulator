// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import { BaseService } from './index'

export default class RobotReassignment extends BaseService {
  static collection = 'robot-reassignments'

  static reassignments(params) {
    return this.list({ params })
  }
}
