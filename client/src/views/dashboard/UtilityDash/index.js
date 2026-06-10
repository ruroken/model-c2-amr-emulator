// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { useState } from "react"
import { Card, CardBody } from "reactstrap"

import LineChart from "../TasksDash/LineChart"
import WeeklyDistance from "./WeeklyDistance"


const UtilityDash = ({ robotId, companyId, query = {} }) => {
  return (
    <div>
      <Card>
        <CardBody>
          <LineChart robotId={robotId} companyId={companyId} title="Distance Traveled" isDistance={true} srvMethod="getDistancePoints" query={query}/>
        </CardBody>
      </Card>
      <WeeklyDistance robotId={robotId} companyId={companyId} />
    </div>
  )
}

export default UtilityDash
