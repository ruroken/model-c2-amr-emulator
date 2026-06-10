import {forwardRef} from "react"
import Select from "react-select"

export const categoryOptions = () => ([
    {
        value: 'scheduled',
        label: 'Scheduled'
    },
    {
        value: 'unscheduled',
        label: 'Unscheduled'
    }
])

export const robotSerialNumbersOptions = (robots) => (robots.map(v => ({value: v._id, label: v.serialNumber})))

export const CategorySelect = forwardRef((props, ref) => {
    return <Select
        ref={ref}
        {...props}
    />
})

export const SerialNumberSelect = forwardRef((props, ref) => {
    return <Select
        ref={ref}
        {...props}
    />
})
