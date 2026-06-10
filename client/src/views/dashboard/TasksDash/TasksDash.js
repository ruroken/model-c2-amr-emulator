// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import LineChart from "./LineChart"


const TasksDash = ({ robotId, companyId }) => {
  return (
    <>
      <LineChart companyId={companyId} robotId={robotId} title="All Tasks" />
      <LineChart companyId={companyId} robotId={robotId} title="Completed Tasks" query={{status: 'completed'}}/>
      <LineChart companyId={companyId} robotId={robotId} title="Failed Tasks" query={{status: 'failed'}}/>
    </>
  )
}

export default TasksDash
