// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

import {Card, CardBody, CardHeader, CardTitle} from "reactstrap"
import DataTable from "react-data-table-component"

const WaypointList = ({maps}) => {
  const columns = [
    {
      name: 'Map Area',
      width: '270px',
      cell: row => row.name
    },
    {
      name: 'Waypoints',
      cell: row => <div>
        {row?.waypoints.map((waypoint, waypointIndex) => (
          <span className='fw-bold' key={waypointIndex}>
          {waypoint.text}{waypointIndex < row?.waypoints.length - 1 && ', '}
        </span>
        ))}
      </div>
    }
  ]

  return (
    <div>
      <Card>
        <CardHeader className="border-bottom">
          <CardTitle tag="h4">Waypoints</CardTitle>
        </CardHeader>
        <CardBody className="react-dataTable p-0">
          <DataTable
            noHeader
            className='react-dataTable'
            columns={columns}
            data={maps}
          />
        </CardBody>
      </Card>
    </div>
  )
}

export default WaypointList
