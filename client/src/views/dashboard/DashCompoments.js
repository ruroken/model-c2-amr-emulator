// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {Button, ButtonGroup} from "reactstrap"

export const defaultFilters = [
  { label: 'Last 24 hours', value: '24-hours', tickAmount: 24 },
  { label: 'Last 7 days', value: '7-days', tickAmount: 7},
  { label: 'Last 30 days', value: '30-days', tickAmount: 30},
  { label: 'Last 90 days', value: '90-days', tickAmount: 30 },
  { label: 'Last 365 days', value: '365-days', tickAmount: 11 }
]

export const graphFilters = [
  { label: 'Hourly', value: 1 },
  { label: 'Per/min', value: 0}
]

export const DashBoardDateFilter = ({filters = defaultFilters, onChange, activeFilter}) => {
  return (
    <ButtonGroup className="mt-md-0 mt-1">
      {filters.map((filter, i) => (
        <Button
          key={i}
          active={activeFilter?.label === filter?.label}
          color="primary"
          outline
          onClick={() => onChange(filter)}
        >
          {filter?.label}
        </Button>
      ))}
    </ButtonGroup>
  )
}
