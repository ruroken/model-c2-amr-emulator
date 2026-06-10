// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {Col, Row} from "reactstrap"

import RobotHeader from "./RobotHeader"
import RobotStatus from "./RobotStatus"

import CartRoutesList from "../../routes/list/CartRoutesList"
import WaypointList from "../../routes/list/WaypointList"
import TasksDash from "../TasksDash/TasksDash"
import WeeklyTasksDash from "../TasksDash/WeeklyTasksDash"
import TimeDash from "../TimeDash"
import UtilityDash from "../UtilityDash"
import ChargingDash from "../ChargingDash"
import CostDash from "../RevenueDash"
import ChargingBatteryDash from "../ChargingDash/ChargingBatteryDash"
import RobotReassignmentList from "../../robotReassignment/list"

const RobotDashboard = ({isCart = false, robot, robotId, robotInfo, maps, showReassignments = false}) => {
  return (
    <div>
      {robotInfo ? (
        <Row className="d-flex mb-3 mx-0 p-0 justify-content-between align-items-stretch mb-1 flex-xxxl-column">
          <Col xs={6} className="pl-0">{robotInfo}</Col>
          <Col xs={6} className="d-flex justify-content-between flex-column pr-0">
              <Col xs={12} className="pr-0">
                  <RobotStatus selectedRobot={robot} id={robot?._id} />
              </Col>

              <Col xs={12} className="pr-0 flex-grow-1">
                  <RobotHeader selectedRobot={robot} id={robot?._id} />
              </Col>
          </Col>
        </Row>
      ) : (
          <Col xs={12} className="pr-0 flex-grow-1">
              <RobotHeader selectedRobot={robot} id={robot?._id} />
          </Col>
      )}

        {isCart && (
            <WaypointList maps={maps}/>
        )}

        {isCart && (
            <CartRoutesList robotId={robotId} />
        )}

        {showReassignments && (
            <RobotReassignmentList robotId={robotId} embedded />
        )}

        {!isCart && (
            <CostDash robotId={robotId} />
        )}
        {!isCart && (
            <TasksDash robotId={robotId}/>
        )}
        {!isCart && (
            <WeeklyTasksDash robotId={robotId}/>
        )}
      {/*<TimeDash robotId={robotId}/>*/}
      <UtilityDash robotId={robotId} />
      <ChargingDash robotId={robotId} />
      {/*<ChargingBatteryDash robotId={robotId} />*/}
    </div>
  )
}

export default RobotDashboard
