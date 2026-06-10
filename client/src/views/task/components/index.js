// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { TaskStatusOptions, PriorityOptions } from "../../components"

export const getTaskStatus = (task) => {
  if (!task) return TaskStatusOptions[0]
  const pv = task.status || TaskStatusOptions[0].value
  return TaskStatusOptions.find(e => e.value === pv) || TaskStatusOptions[0]
} 

export const getTaskPriority = (task) => {
  if (!task) return PriorityOptions[1]
  const pv = task.priority || PriorityOptions[1].value
  return PriorityOptions.find(e => e.value === pv) || PriorityOptions[1]
} 

export const canCancelTask = (task) => {
  if (!task) return false
  return ['pending', 'assigned', 'in-progress'].includes(task.status)
}

export const canEditTask = (task) => {
  if (!task) return false
  return ['pending', 'assigned'].includes(task.status)
}

export const canRestartTask = (task) => {
  if (!task) return false
  return ['failed', 'canceled'].includes(task.status)
}