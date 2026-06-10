// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useMemo} from "react"
import {Link} from "react-router-dom"
import {IoMapOutline } from "react-icons/io5"
import {Bounce, toast} from "react-toastify"
import {Button} from "reactstrap"


const MapButton = ({env, robot, pathname, wrapButton = false, disabled}) => {

  const disabledClick = () => {
    toast.warning('Map is not present for this environment', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
  }
  const hasMap = () => { return true }
  const size = wrapButton ? 16 : 23
  const disabledIcon = useMemo(() => (
    <IoMapOutline
      size={size}
      style={{stroke: '#b4b2b2'}}
      onClick={disabledClick}
      className={`${!wrapButton ? 'me-50' : ''} cursor-pointer`}
      title="View Map"
    />
  ), [size, wrapButton])

  const activeIcon = useMemo(() => (
    <IoMapOutline size={size} style={{color: '#fff'}} title="View Map" />
  ), [size])

  return !hasMap() ? (
    wrapButton ? (
      <Button color="primary" disabled={!hasMap() || disabled}>
        {activeIcon}
        &nbsp;
        Area Map
      </Button>
    ) : disabledIcon
  ) : (
    <Link style={{pointerEvents: disabled ? 'none' : 'initial'}} to={{pathname : pathname || `/environment/${env._id}/mapview`}}>
      {wrapButton ? (
        <Button color="primary" disabled={!hasMap() || disabled}>
          {activeIcon}
          &nbsp;
          Area Map
        </Button>
      ) : activeIcon}
    </Link>
  )
}

export default MapButton
