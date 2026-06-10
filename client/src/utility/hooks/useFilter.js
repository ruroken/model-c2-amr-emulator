// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
/*
  This hook returns component and filter data.
  Pass array of fields you want to filter:
  {
    name: 'name of filter (companyId, robotId)',
    label: 'Label for input',
    component: component (default <Input /> reactstrap),
    omit: not show input (default - false)
  }
*/
import {useEffect, useMemo, useState} from "react"
import {Row, Col, Label, Input} from "reactstrap"
import {debounce} from "../Utils"

const RenderInput = ({handleChange, field, props = {}}) => {
  const ResultInput = field.component  ? field.component : Input
  const { lg, ...rest } = props
  return (
    <Col lg={field.lg ? field.lg : (props.lg ? props.lg : 4)} md={6}>
      <Label>{field.label}</Label>
      <ResultInput {...rest} onChange={handleChange} name={field.name}/>
    </Col>
  )
}

const FilterComponent = ({handleChange, inputChange, fields, actionComponent}) => {
  return (
    <Row className="py-1 w-100">
      {fields.map((field) => {
        const onChange = !field.component ? inputChange : handleChange
        return (
          !!field.omit ? null : (
            <RenderInput
              key={field.name}
              handleChange={e => onChange(e, field.name)}
              field={field}
              props={{lg: fields?.filter(f => !f.omit)?.length === 4 && 3}}
            />
          )
        )
      })}
      {actionComponent}
    </Row>
  )
}

export const useFilter = ({fields, actionComponent}) => {
  const [searchData, setSearchData] = useState({})
  const [filter, setFilter] = useState({})
  
  const inputChange = useMemo(() => debounce(({ target: { name, value } }) => {
    setSearchData(prev => ({...prev, [name]: value}))
  }), [])
  
  const handleChange = (inputData, name) => {
    const value = inputData?.value ? inputData.value : inputData

    setSearchData({...searchData, [name]: value})
  }

  useEffect(() => {
    const search = { ...searchData }
    for (const key in search) {
      if (!search[key]) delete search[key]
    }
    setFilter(prev => (JSON.stringify(prev) === JSON.stringify(search) ? prev : search))
  }, [searchData])
  
  return {
    filter,
    FilterComponent: (
      <FilterComponent
        handleChange={handleChange}
        inputChange={inputChange}
        fields={fields}
        searchData={searchData}
        actionComponent={actionComponent}
      />
    ),
    clearFilter: () => setFilter({})
  }
}
