import {forwardRef} from "react"
import Select from "react-select"

export const cartWaypointOptions = ({maps, routeId}) => {
    const formattedWaypoints = []

    if (routeId) {
        return maps.find(map => map._id === routeId)?.waypoints.map(waypoint => ({value: waypoint._id, label: waypoint.text}))
    }

    for (let i = 0; i < maps.length; i++) {
        formattedWaypoints.push(...maps[i].waypoints.map(waypoint => ({value: waypoint._id, label: `${maps[i].name} - ${waypoint.text}`, map: maps[i]._id})))
    }

    return formattedWaypoints
}

export const cartMapOptions = (maps) => {
    return maps.map(map => ({value: map._id, label: map.name}))
}

export const cartVoiceOptions = () => ([
    {
        value: 'alloy',
        label: 'Alloy'
    },
    {
        value: 'echo',
        label: 'Echo'
    },
    {
        value: 'fable',
        label: 'Fable'
    },
    {
        value: 'onyx',
        label: 'Onyx'
    },
    {
        value: 'nova',
        label: 'Nova'
    },
    {
        value: 'shimmer',
        label: 'Shimmer'
    }
])

export const WaypointListSelect = forwardRef((props, ref) => {
    return <Select
        ref={ref}
        {...props}
    />
})

export const MapListSelect = forwardRef((props, ref) => {
    return <Select
        ref={ref}
        {...props}
    />
})

export const WaypointVoiceSelect = forwardRef((props, ref) => {
    return <Select
        ref={ref}
        {...props}
    />
})
