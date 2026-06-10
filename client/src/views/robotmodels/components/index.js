import {forwardRef} from "react"
import Select from "react-select"

const types = ['robot', 'cart']
const typesOptions = types.map(v => ({value: v, label: v.charAt(0).toUpperCase() + v.slice(1)}))
export const getType = type => typesOptions.filter(x => x.value === type)[0]


export const TypeSelect = forwardRef((props, ref) => {
    return <Select
        options={typesOptions}
        ref={ref}
        {...props}
    />
})
