// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { UncontrolledTooltip } from 'reactstrap'
import { formatDateTime } from "../../../utility/Utils"
import {useSelector} from "react-redux"


const MovementMapPin = ({ pins, convertMetersToPixels }) => {
    const { userData: { settings } } = useSelector(state => state.auth)

    const pinArray = pins.positions ? pins.positions : pins

  return (
      pinArray.map((pos, i) => {
          const nextPoint = pins[i + 1]
          let currPointInPixels = {x: 0, y: 0}
          let nextPointInPixels = {x: 0, y: 0}
          let angle = 0
          let lineLength = 0

          if (nextPoint) {
              currPointInPixels = convertMetersToPixels(pos)
              nextPointInPixels = convertMetersToPixels(nextPoint)
              angle = Math.atan2(currPointInPixels.y - nextPointInPixels.y, currPointInPixels.x - nextPointInPixels.x) / Math.PI * 180
              lineLength = Math.sqrt(((nextPointInPixels.x - currPointInPixels.x) ** 2) + ((nextPointInPixels.y - currPointInPixels.y) ** 2))
          }

      return (
        <div key={i} className="position-absolute zindex-2" style={{left: currPointInPixels.x, bottom: currPointInPixels.y}}>
          <div className={`position-pin${i === 0 ? '-active' : ''}`} id={`mapPin${i}`}/>
          <UncontrolledTooltip placement="top" target={`mapPin${i}`}>
            {formatDateTime(pos.date, settings?.dateFormat, settings?.timeFormat)}
          </UncontrolledTooltip>
          {!!nextPoint && (
            <>
              <div
                className="position-absolute bg-primary"
                style={{
                  transform: `rotate(${180 - angle}deg)`,
                    bottom: 0,
                    transformOrigin: '0 0',
                    width: lineLength || 0,
                    height: '2px'
                }}
              />
            </>
          )}
        </div>
      )
    })
  )
}

export default MovementMapPin
