// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { PriorityOptions } from "../../components"

export const getTaskPriority = (task) => {
  if (!task) return PriorityOptions[1]
  const pv = task.priority || PriorityOptions[1].value
  return PriorityOptions.find(e => e.value === pv) || PriorityOptions[1]
} 
