// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"

import RobotDashboard from "./index"
import { robotsList } from '../../robot/store'

export const RobotsList = () => {
  const dispatch = useDispatch()
  const store = useSelector(state => state.robots)

  useEffect(() => {
    dispatch(
      robotsList({})
    )
  }, [dispatch])

  return (
    <div>
      {store.data.map((robot) => (
        <RobotDashboard robot={robot} key={robot._id}/>
      ))}
    </div>
  )
}