import * as fabric from "fabric"
import * as uuid from 'uuid'

import {canvasObjectType, simpleDrawZoneTypes, trackedObjectTypes, zoneColor, convertCoordsMode} from "./constants.js"
import {radiansToDegrees} from "./utils"

const pinIcon  = "/assets/map/pin.svg"
const robotIcon  = "/assets/map/robot-C2.svg"
// const chargingStationIcon  = "/assets/map/charging_station.svg"

const NEW_ZONE_DEFAULT_SIZE = 100
const DEFAULT_PIN_SIZE = 25
let pinSize = DEFAULT_PIN_SIZE

export default class MapCanvas {
    __selector = null
    __canvas = null
    __mapImage = null
    __fabricMapImage = null
    __pins = []
    __zones = []
    __mapDescr = {}
    __updateTimer = null
    __selectedZoneId = null
    __zoom = 1
    __isEditable = false
    __isShowPins = true
    __deltaPosition = {
        left: 0,
        top: 0
    }

    constructor(params) {
        const {
            selector,
            width,
            height,
            mapImage,
            zoom,
            pins,
            zones,
            mapDescr,
            onZoneChange,
            onZoneSelected
        } = params

        this.options = {
            width: width || 0,
            height: height || 0
        }

        this.__selector = selector
        this.__mapImage = mapImage
        this.__zoom = zoom
        this.__pins = pins
        this.__zones = zones
        this.__mapDescr = mapDescr

        this.onZoneChange = onZoneChange
        this.onZoneSelected = onZoneSelected

        this.__initMap()
    }

    async __initMap() {
        this.__canvas = new fabric.Canvas("canvas", {
            preserveObjectStacking: true,
            selection: false,
            stopContextMenu: true,
            imageSmoothingEnabled: false
        })

        this.__canvas.setDimensions({width: this.options.width, height: this.options.height})
        this.__canvas.calcOffset()

        this.__canvas.selection = false

        this.__canvas.forEachObject((obj) => {
            obj.selectable = true
            obj.evented = true
        })

        await this.__renderMap()
        this.__zones = this.formatZones({zones: this.__zones, mode: convertCoordsMode.METERS_TO_PIXELS})
        this.setZoom = this.__zoom
        this.__addListeners()
    }

    __addListeners() {
        // selection events
        this.__canvas.on("selection:created", (e) => {
            this.__selectedZoneId = e.selected[0]._id
            this.onZoneSelected(true)
        })

        this.__canvas.on("selection:updated", (e) => {
            this.__selectedZoneId = e.selected[0]._id
            this.onZoneSelected(true)
        })

        this.__canvas.on("selection:cleared", () => {
            this.__selectedZoneId = null
            this.onZoneSelected(false)
        })

        // object events
        this.__canvas.on("object:added", (e) => {
            if (trackedObjectTypes.includes(e.target.objType) || e.target.objType === canvasObjectType.KEEP_OUT) {
                this.__selectedZoneId = null
                this.onZoneSelected(false)

                if (this.__isEditable) {
                    this.__canvas.setActiveObject(e.target)
                }
            }
        })

        this.__canvas.on("object:moving", (e) => {
            const obj = e.target

            // this.__checkObjectPosition(obj)

            this.onZoneChange(true)
        })

        this.__canvas.on("object:rotating", (e) => {
            if (e.target?._id === this.__selectedZoneId) {
                const newCoords = e.target.getCoords()
                const currentZoneInZones = this.__zones[this.__zones.findIndex(zone => zone._id === this.selectedZoneId)]

                currentZoneInZones.coords = currentZoneInZones.coords.map((point, index) => (
                  {
                      ...point,
                      x: newCoords[index].x - this.__deltaPosition.left,
                      y: newCoords[index].y - this.__deltaPosition.top
                  }
                ))

                if (currentZoneInZones.type === canvasObjectType.DIRECTIONAL) {
                    currentZoneInZones.options = {
                        angle: this.__normalizeFabricAngle(e.target.angle)
                    }
                }
            }

            this.onZoneChange(true)
        })

        this.__canvas.on("object:scaling", (e) => {
            const obj = e.target

            if (e.target?._id === this.__selectedZoneId) {
                const newCoords = e.target.getCoords()

                this.__zones[this.__zones.findIndex(zone => zone._id === this.selectedZoneId)].coords = this.__zones[this.__zones.findIndex(zone => zone._id === this.selectedZoneId)].coords.map((point, index) => (
                  {
                      ...point,
                      x: newCoords[index].x - this.__deltaPosition.left,
                      y: newCoords[index].y - this.__deltaPosition.top
                  }
                ))
            }
            // this.__checkObjectPosition(obj)

            this.onZoneChange(true)

            if (obj.type === canvasObjectType.DIRECTIONAL) {

            }
        })

        // mouse events
        this.__canvas.on("mouse:down", (opt) => {
            const evt = opt.e

            if (evt.altKey) {
                this.__canvas.selection = true
            } else {
                this.__canvas.selection = false
            }

            if (this.__zoom > 1 && (opt.target?.objType === canvasObjectType.IMAGE || !this.__isEditable)) {
                this.__canvas.isDragging = true
                this.__canvas.selection = false
                this.__canvas.lastPosX = evt.clientX
                this.__canvas.lastPosY = evt.clientY
            }
        })

        this.__canvas.on("mouse:move", (opt) => {
            if (this.__canvas.isDragging) {
                const e = opt.e
                const vpt = this.__canvas.viewportTransform

                vpt[4] += e.clientX - this.__canvas.lastPosX
                vpt[5] += e.clientY - this.__canvas.lastPosY

                this.__canvas.requestRenderAll()

                this.__canvas.lastPosX = e.clientX
                this.__canvas.lastPosY = e.clientY
            }
        })

        this.__canvas.on("mouse:up", (e) => {
            this.__canvas.setViewportTransform(this.__canvas.viewportTransform)

            this.__canvas.isDragging = false
            this.__canvas.selection = true

            // Update coords after selected Zone drag. Only if selected Zone objType = KEEP_OUT_V2
            if (e.target?._id === this.__selectedZoneId && e.target && trackedObjectTypes.includes(e.target.objType)) {
                const newCoords = e.target.getCoords()

                this.__zones[this.__zones.findIndex(zone => zone._id === this.selectedZoneId)].coords = this.__zones[this.__zones.findIndex(zone => zone._id === this.selectedZoneId)].coords.map((point, index) => (
                  {
                      ...point,
                      x: newCoords[index].x - this.__deltaPosition.left,
                      y: newCoords[index].y - this.__deltaPosition.top
                  }
                ))
            }
        })
    }

    async __renderMap() {
        if (this.__mapImage) {
            return fabric.Image.fromURL(this.__mapImage)
              .then((oImg) => {
                  this.__fabricMapImage = oImg
                  this.__fabricMapImage.set({
                      objType: canvasObjectType.IMAGE,
                      selectable: false,
                      stroke: '#283046',
                      originX: "center",
                      originY: "center",
                      centeredRotation: true,
                      strokeWidth: 1
                  })

                  this.__fabricMapImage.rotate(-90)
                  this.setCanvasSizes({width: this.options.width, height: this.options.height})
                  this.__canvas.add(oImg)
                  // this.__canvas.centerObject(oImg)
              })
        }
    }

    __renderPin(pin) {
        fabric.loadSVGFromURL(pin.type === 'robot' ? robotIcon : pinIcon).then((svg) => {
            const svgGroup = fabric.util.groupSVGElements(svg.objects, svg.options)
            const dataUrl = svgGroup.toDataURL({ multiplier: 2 })
            fabric.Image.fromURL(dataUrl).then((fabricPin) => {
                const bounds = fabricPin.getBoundingRect()
                fabricPin.set({
                    objType: canvasObjectType.PIN,
                    scaleY: 1,
                    scaleX: 1,
                    originX: "center",
                    originY: "center",
                    left: this.__deltaPosition.left + pin.x,
                    top: this.__deltaPosition.top + pin.y,
                    visible: true,
                    centeredScaling: true,
                    objectCaching: false,
                    selectable: false
                })

                fabricPin.scaleToWidth(pinSize)
                fabricPin.scaleToHeight(pinSize)

                fabricPin.set({
                    angle: pin.angle === 0 ? 0 : this.__rosToFabricAngle(pin.angle)
                })

                fabricPin.on('mouseover', (e) => {
                    this.__canvas.getObjects().forEach((obj) => {
                        if (obj.objType === canvasObjectType.TOOLTIP) {
                            this.__canvas.remove(obj)
                        }
                    })

                    this.__renderTooltip(pin)
                })

                fabricPin.on('mouseout', (e) => {
                    this.__canvas.getObjects().forEach((obj) => {
                        if (obj.objType === canvasObjectType.TOOLTIP) {
                            this.__canvas.remove(obj)
                        }
                    })
                })
                this.__canvas.add(fabricPin)
            })

        })
    }

    __renderPins(pins) {
        let robotPin = null

        this.formatWaypoints(pins).forEach((pin) => {
            if (pin.type === 'robot') {
                robotPin = pin
            } else {
               this.__renderPin(pin)
            }
        })

        if (robotPin) {
            this.__renderPin(robotPin)
        }
    }

    __renderZones(zones) {
        zones.map(zone => {
            this.__renderZone(zone)
        })
    }

    __renderZone(zone) {
        const _zone = {
            ...zone,
            coords: zone.coords.map((coords) => {
                return  {
                    ...coords,
                    x: coords.x + this.__deltaPosition.left,
                    y: coords.y + this.__deltaPosition.top
                }
            })
        }

        if (trackedObjectTypes.includes(_zone.type)) {
            const rectProps = this.__polygonToRect(_zone.coords)

            const shape = new fabric.Rect({
                ...rectProps,
                _id: _zone._id,
                objectCaching: false,
                selectable: this.__isEditable,
                hasBorders: this.__isEditable,
                hasControls: this.__isEditable,
                fill: `rgba(${zoneColor[_zone.type]}, 0.3)`,
                stroke: `rgba(${zoneColor[_zone.type]}, 1)`
            })

            const arrowSize = Math.min(shape.width / 2, 30) // Smaller font size to fit multiple arrows
            const arrowSpacing = arrowSize * 1.8 // Spacing between arrows (adjust as needed)
            const arrowOffset = shape.width / 4 // Horizontal offset to place arrows in each half
            const numArrows = Math.floor(shape.height / arrowSpacing) // Number of arrows per side

            if (_zone.type === canvasObjectType.DIRECTIONAL) {
                _zone.options = {
                    angle: _zone.options?.angle || rectProps.angle
                }

                shape.set({
                    angle: 0,
                    selectable: false,
                    hasBorders: false,
                    hasControls: false
                })

                const arrows = []

                // Calculate vertical positions for arrows
                for (let i = 0; i < numArrows; i++) {
                    const yPos = (shape.top - (shape.height / 2)) + (arrowSpacing * (i + 0.8))

                    const arrow = new fabric.IText('↑', {
                        fontFamily: 'Montserrat',
                        fontWeight: 'bold',
                        fontSize: arrowSize,
                        left: shape.left,
                        top: yPos,
                        originX: 'center',
                        originY: 'center',
                        strokeWidth: 1,
                        fill: '#0EAC00',
                        stroke: '#0EAC00'
                    })

                    arrows.push(arrow)
                }

                    const directionalZoneGroup = new fabric.Group([shape, ...arrows], {
                        ...rectProps,
                        _id: _zone._id,
                        objType: _zone.type,
                        objectCaching: false,
                        selectable: this.__isEditable,
                        hasBorders: this.__isEditable,
                        hasControls: this.__isEditable,
                        fill: `rgba(${zoneColor[_zone.type]}, 0.3)`,
                        stroke: `rgba(${zoneColor[_zone.type]}, 1)`,
                        borderColor: "#4f63a3",
                        cornerColor: "#4f63a3",
                        cornerStrokeColor: "#283046",
                        cornerSize: 10,
                        transparentCorners: false,
                        cornerStyle: "circle"
                    })

                    this.__canvas.add(directionalZoneGroup)
            }

            if (_zone.type === canvasObjectType.SLOPE) {
                _zone.options = {
                    slopeAngle: _zone.options?.slopeAngle || 0
                }

                shape.set({
                    angle: 0,
                    selectable: false,
                    hasBorders: false,
                    hasControls: false
                })

                const arrows = []

                // Calculate vertical positions for arrows
                for (let i = 0; i < numArrows; i++) {
                    const yPos = (shape.top - (shape.height / 2)) + (arrowSpacing * (i + 0.8))

                    const arrow = new fabric.IText('↑', {
                        fontFamily: 'Montserrat',
                        fontWeight: 'bold',
                        fontSize: arrowSize,
                        left: shape.left,
                        top: yPos,
                        originX: 'center',
                        originY: 'center',
                        strokeWidth: 1,
                        fill: '#2D098E',
                        stroke: '#2D098E'
                    })

                    arrows.push(arrow)
                }

                    const slopeZoneGroup = new fabric.Group([shape, ...arrows], {
                        ...rectProps,
                        _id: _zone._id,
                        objType: _zone.type,
                        objectCaching: false,
                        selectable: this.__isEditable,
                        hasBorders: this.__isEditable,
                        hasControls: this.__isEditable,
                        fill: `rgba(${zoneColor[_zone.type]}, 0.3)`,
                        stroke: `rgba(${zoneColor[_zone.type]}, 1)`,
                        borderColor: "#4f63a3",
                        cornerColor: "#4f63a3",
                        cornerStrokeColor: "#283046",
                        cornerSize: 10,
                        transparentCorners: false,
                        cornerStyle: "circle"
                    })

                    this.__canvas.add(slopeZoneGroup)
            }

            if (_zone.type === canvasObjectType.TRAFFIC) {
                shape.set({
                    angle: 0,
                    selectable: false,
                    hasBorders: false,
                    hasControls: false
                })

                const centerLine = this.__drawVerticalCenterLine(shape)

                const rightArrows = []
                const leftArrows = []

                // Calculate vertical positions for arrows
                for (let i = 0; i < numArrows; i++) {
                    const yPos = (shape.top - (shape.height / 2)) + (arrowSpacing * (i + 0.8))

                    const rightArrow = new fabric.IText('↑', {
                        fontFamily: 'Montserrat',
                        fontWeight: 'bold',
                        fontSize: arrowSize,
                        left: shape.left + arrowOffset,
                        top: yPos,
                        originX: 'center',
                        originY: 'center',
                        strokeWidth: 1,
                        fill: '#2D8739',
                        stroke: '#2D8739'
                    })

                    const leftArrow = new fabric.IText('↓', {
                        fontFamily: 'Montserrat',
                        fontWeight: 'bold',
                        fontSize: arrowSize,
                        left: shape.left - arrowOffset,
                        top: yPos,
                        originX: 'center',
                        originY: 'center',
                        strokeWidth: 1,
                        fill: '#2D8739',
                        stroke: '#2D8739'
                    })

                    rightArrows.push(rightArrow)
                    leftArrows.push(leftArrow)
                }

                const trafficZoneGroup = new fabric.Group(
                  [shape, centerLine, ...rightArrows, ...leftArrows], {
                    ...rectProps,
                    _id: _zone._id,
                    objType: _zone.type,
                    objectCaching: false,
                    selectable: this.__isEditable,
                    hasBorders: this.__isEditable,
                    hasControls: this.__isEditable,
                    fill: `rgba(${zoneColor[_zone.type]}, 0.3)`,
                    stroke: `rgba(${zoneColor[_zone.type]}, 1)`,
                    borderColor: "#4f63a3",
                    cornerColor: "#4f63a3",
                    cornerStrokeColor: "#283046",
                    cornerSize: 10,
                    transparentCorners: false,
                    cornerStyle: "circle"
                })

                this.__canvas.add(trafficZoneGroup)
            }

            if (simpleDrawZoneTypes.includes(_zone.type)) {
                shape.set({
                    objType: _zone.type,
                    borderColor: "#4f63a3",
                    cornerColor: "#4f63a3",
                    cornerStrokeColor: "#283046",
                    cornerSize: 10,
                    transparentCorners: false,
                    cornerStyle: "circle"
                })

                this.__canvas.add(shape)
            }
        }

        if (_zone.type === canvasObjectType.KEEP_OUT) {
            const shape = new fabric.Polygon(
              _zone.coords,
              {
                  _id: _zone._id,
                  objType: _zone.type,
                  objectCaching: false,
                  selectable: this.__isEditable,
                  hasBorders: this.__isEditable,
                  hasControls: false,
                  originX: 'center',
                  originY: 'center',
                  lockMovementX: this.__isEditable,
                  lockMovementY: this.__isEditable,
                  lockRotation: this.__isEditable,
                  lockScalingFlip: this.__isEditable,
                  lockScalingX: this.__isEditable,
                  lockScalingY: this.__isEditable,
                  lockSkewingX: this.__isEditable,
                  lockSkewingY: this.__isEditable,

                  fill: `rgba(${zoneColor[_zone.type]}, 0.3)`,
                  stroke: `rgba(${zoneColor[_zone.type]}, 1)`,

                  borderColor: "#4f63a3",
                  cornerColor: "#4f63a3",
                  cornerStrokeColor: "#283046",
                  cornerSize: 10,
                  transparentCorners: false,
                  cornerStyle: "circle"
              }
            )

            this.__canvas.add(shape)
        }
    }

    __renderTooltip(pin) {
        const tooltipText = new fabric.IText(pin.text, {
            fontFamily: 'Montserrat',
            left: 5,
            top: 5,
            fontSize: 12,
            fill: '#ffffff'
        })

        const tooltipBg = new fabric.Rect({
            width: tooltipText.width + 10,
            height: tooltipText.height + 10,
            fill: 'rgba(36, 36, 36, 0.95)',
            rx: 5,
            ry: 5
        })

        const tooltipGroup = new fabric.Group([tooltipBg, tooltipText])
        tooltipGroup.set({
            objType: canvasObjectType.TOOLTIP,
            originX: "center",
            originY: "bottom",
            left: this.__deltaPosition.left + pin.x,
            top: (this.__deltaPosition.top + pin.y) - (pinSize / 2) - (2 / this.__zoom),
            scaleY: 1 / this.__zoom,
            scaleX: 1 / this.__zoom,
            selectable: false
        })

        this.__canvas.add(tooltipGroup)
    }

    __polygonToRect(points) {
        if (!points || points.length !== 4) {
            throw new Error('Polygon must have exactly 4 points')
        }

        // We calculate the side vectors to determine the dimensions and angle
        const dx1 = points[1].x - points[0].x
        const dy1 = points[1].y - points[0].y
        const dx2 = points[2].x - points[1].x
        const dy2 = points[2].y - points[1].y

        // Side lengths (hypotenuses of triangles)
        const width = Math.sqrt((dx1 * dx1) + (dy1 * dy1))
        const height = Math.sqrt((dx2 * dx2) + (dy2 * dy2))

        // Rotation angle based on the first side
        const angle = Math.atan2(dy1, dx1) * (180 / Math.PI)

        // Polygon center (average point of all coordinates)
        const centerX = (((points[0].x + points[1].x) + points[2].x) + points[3].x) / 4
        const centerY = (((points[0].y + points[1].y) + points[2].y) + points[3].y) / 4

        // Create fabric.Rect object
        return new fabric.Rect({
            left:  centerX,
            top: centerY,
            width,
            height,
            angle,
            originX: 'center',
            originY: 'center'
        })
    }

    __normalizeFabricAngle(angle) {
        // Ensuring that the angle is in the range [0, 360]
        angle = ((angle % 360) + 360) % 360

        // Transforming into the range [-180, 180]
        if (angle > 180) {
            return angle - 360
        }
        return angle
    }

    __rosToFabricAngle(angle) {
        const angleInDegrees = radiansToDegrees(-angle)
        const deg = (angleInDegrees + 360) % 360

        return deg + 180 || 0
    }

    __drawVerticalCenterLine(object) {
        // Getting the center of the object
        const center = object.getCenterPoint()

        // Determining the line height (can be taken from the object's height or set as a fixed value)
        const lineHeight = object.height || 100 // Use object height or fixed value

        // Creating a vertical line (from center.y - lineHeight/2 to center.y + lineHeight/2)
        const line = new fabric.Line([
            center.x, center.y - (lineHeight / 2),  // Starting point (middle at the top)
            center.x, center.y + (lineHeight / 2)   // Starting point (middle at the bottom)
        ], {
            stroke: `rgba(${zoneColor[canvasObjectType.TRAFFIC]}, 1)`,
            strokeWidth: 2,
            selectable: false,
            evented: false,
            originX: 'center',
            originY: 'center'
        })

        // Linking the line to the object
        line._linkedObject = object

        return line
    }

    setCanvasSizes({ width = 0, height = 0 }) {
        // Save old dimensions for coordinate recalculation
        const oldWidth = this.options.width
        const oldHeight = this.options.height

        let w, h = 0

        // const isCanvasAspectGreater = (width / height) >= (this.__fabricMapImage.width / this.__fabricMapImage.height)
        const isCanvasAspectGreater = (width / height) >= (this.__fabricMapImage.height / this.__fabricMapImage.width)
        if (isCanvasAspectGreater) {
            h = height
            // w = (this.__fabricMapImage.width * h) / this.__fabricMapImage.height
            w = (this.__fabricMapImage.height * h) / this.__fabricMapImage.width
        } else {
            w = width
            // h = (this.__fabricMapImage.height * w) / this.__fabricMapImage.width
            h = (this.__fabricMapImage.width * w) / this.__fabricMapImage.height
        }

        this.__canvas.setDimensions({width, height})

        this.__deltaPosition = {
            left: Math.max(0, (width - w) / 2),
            top: Math.max(0, (height - h) / 2)
        }

        this.__fabricMapImage.scaleToWidth(w)
        this.__fabricMapImage.scaleToHeight(h)
        this.__fabricMapImage.set({
            top:  (h / 2) + this.__deltaPosition.top,
            left: (w / 2) + this.__deltaPosition.left
        })
        this.options.width = w
        this.options.height = h

        // Recalculate zone and pin coordinates only if dimensions have changed
        if (oldWidth && oldHeight && (w !== oldWidth || h !== oldHeight)) {
            const scaleX = w / oldWidth // Relative scale along X
            const scaleY = h / oldHeight // Relative scale along Y

            // Update zone coords
            this.__zones = this.__zones.map((zone) => ({
                ...zone,
                coords: zone.coords.map((point) => ({
                    ...point,
                    x:  isCanvasAspectGreater ? point.x * scaleY : point.x * scaleX, // Scale relative to the old size
                    y:  isCanvasAspectGreater ? point.y * scaleY : point.y * scaleX
                }))
            }))
        }
    }

    __convertMetersToPixels(position) {
        const {resolution, origin, width, height} = this.__mapDescr

        const uiCoeffX = this.options.width / height
        const uiCoeffY = this.options.height / width

        // return ({
        //     x: ((position.x - origin[0]) / resolution) * uiCoeffX,
        //     y: this.options.height - (((position.y - origin[1])  / resolution) * uiCoeffY)
        // })

        return ({
            x: this.options.width - (((position.y - origin[1]) / resolution) * uiCoeffX),
            y: this.options.height - (((position.x - origin[0]) / resolution) * uiCoeffY)
        })
    }

    __convertPixelsToMeters(position) {
        const {resolution, origin, width, height} = this.__mapDescr

        const uiCoeffX = this.options.width / height
        const uiCoeffY = this.options.height / width

        // return ({
        //     x: ((position.x / uiCoeffX) * resolution) + origin[0],
        //     y: (((this.options.height - position.y) / uiCoeffY) * resolution) + origin[1]
        // })

        return ({
            x: (((this.options.height - position.y) / uiCoeffY) * resolution) + origin[0],
            y: (((this.options.width - position.x) / uiCoeffX) * resolution) + origin[1]
        })
    }

    formatZones({zones, mode = ''}) {
        return zones?.map(zone => {
            return ({
                ...zone,
                coords: zone?.coords.map((point) => {
                    switch (mode) {
                        case convertCoordsMode.METERS_TO_PIXELS:
                            return ({...point, ...this.__convertMetersToPixels({x: point?.x, y: point?.y})})

                        case convertCoordsMode.PIXELS_TO_METERS:
                            return ({...point, ...this.__convertPixelsToMeters({x: point?.x, y: point?.y})})

                        default:
                            return point
                    }
                })
            })
        })
    }

    updateMap() {
        this.__canvas.getObjects().forEach((obj) => {
            if (obj.objType !== canvasObjectType.IMAGE) {
                this.__canvas.remove(obj)
            }
        })

        clearTimeout(this.__updateTimer)
        this.__updateTimer = setTimeout(() => {
            this.__renderZones(this.__zones)
            if (this.__isShowPins) {
                this.__renderPins(this.__pins)
            }
            this.__canvas.requestRenderAll()
        }, 150)

    }

    formatWaypoints(waypoints) {
        return waypoints.map(waypoint => {
            const isRobotAbsent = waypoint.type === 'robot' && (waypoint.x === 0 && waypoint.y === 0)

            const positionInPixels = isRobotAbsent ? {x: 0, y: pinSize} : this.__convertMetersToPixels({x: waypoint.x, y: waypoint.y})

            return ({
                ...waypoint,
                ...positionInPixels
            })
        })
    }

    onReady = () => {
    }

    addNewShape(type = canvasObjectType.KEEP_OUT_V2) {
        const canvasCenter = this.__canvas.getCenterPoint()
        const newZoneId = `uuid-${uuid.v4()}`

        this.__canvas.getObjects().forEach((obj) => {
            if (trackedObjectTypes.includes(obj.objType) || obj.objType === canvasObjectType.KEEP_OUT) {
                this.__canvas.remove(obj)
            }
        })

        this.__zones.push({
            _id: newZoneId,
            type,
            coords: [
                {
                    x: (canvasCenter.x - ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom)) - this.__deltaPosition.left,
                    y: (canvasCenter.y - ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom) - this.__deltaPosition.top)
                },
                {
                    x: (canvasCenter.x + ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom)) - this.__deltaPosition.left,
                    y: (canvasCenter.y - ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom) - this.__deltaPosition.top)
                },
                {
                    x: (canvasCenter.x + ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom)) - this.__deltaPosition.left,
                    y: (canvasCenter.y + ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom) - this.__deltaPosition.top)
                },
                {
                    x: (canvasCenter.x - ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom)) - this.__deltaPosition.left,
                    y: (canvasCenter.y + ((NEW_ZONE_DEFAULT_SIZE / 2) / this.__zoom) - this.__deltaPosition.top)
                }
            ]
        })

        this.onZoneChange(true)

        this.__renderZones(this.__zones)


        this.__canvas.viewportCenterObject(this.__canvas.getObjects().find(obj => obj._id === newZoneId))

        const newCoords = this.__canvas.getObjects().find(obj => obj._id === newZoneId).getCoords()

        this.__zones[this.__zones.findIndex(zone => zone._id === newZoneId)].coords = this.__zones[this.__zones.findIndex(zone => zone._id === newZoneId)].coords.map((point, index) => (
          {
              ...point,
              x: newCoords[index].x - this.__deltaPosition.left,
              y: newCoords[index].y - this.__deltaPosition.top
          }
        ))

        this.__canvas.setActiveObject(this.__canvas.getObjects().find(obj => obj._id === newZoneId))
    }

    updateZones(zones) {
        this.__zones = zones

        this.__canvas.getObjects().forEach((obj) => {
            if (trackedObjectTypes.includes(obj.objType) || obj.objType === canvasObjectType.KEEP_OUT) {
                this.__canvas.remove(obj)
            }
        })

        this.__renderZones(zones)
    }

    get selectedZoneId() {
        return this.__selectedZoneId
    }

    get zones() {
        return this.__zones
    }

    set zones(zones) {
        this.__zones = zones
    }

    set setZoom(zoom) {
        this.__zoom = zoom

        this.__canvas.zoomToPoint(
          { x: this.__canvas.getCenterPoint().x, y: this.__canvas.getCenterPoint().y },
          zoom
        )

        if (zoom <= 1) {
            const vpt = this.__canvas.viewportTransform

            this.__canvas.lastPosX = 0
            this.__canvas.lastPosY = 0
            vpt[4] = this.__canvas.lastPosX
            vpt[5] = this.__canvas.lastPosY
            this.__canvas.discardActiveObject()
            this.__canvas.requestRenderAll()
        }

        if (this.__pins.length > 0) {
            pinSize = DEFAULT_PIN_SIZE / zoom

            this.updateMap()
        }
    }

    set setIsEditable(state) {
        this.__isEditable = state

        // If editable is true - remove pins, tooltips, zones and rerender only zones.
        if (state) {
            this.__canvas.getObjects().forEach((obj) => {
                if (obj.objType !== canvasObjectType.IMAGE) {
                    this.__canvas.remove(obj)
                }
            })

            this.__renderZones(this.__zones)
            this.__renderPins(this.__pins)
        } else {
            // If editable is false - remove zones. Rerender pins, tooltips, zones
            this.__canvas.getObjects().forEach((obj) => {
                if (trackedObjectTypes.includes(obj.objType) || obj.objType === canvasObjectType.KEEP_OUT) {
                    this.__canvas.remove(obj)
                }
            })

            this.__renderZones(this.__zones)
            this.__renderPins(this.__pins)
        }
    }

    set setIsShowPins(state) {
        this.__isShowPins = state

        this.__canvas.getObjects().forEach((obj) => {
            if (obj.objType === canvasObjectType.PIN || obj.objType === canvasObjectType.TOOLTIP) {
                this.__canvas.remove(obj)
            }
        })

        if (state) {
            this.__renderPins(this.__pins)
        }
    }

    set setCurrentZoneOptions(options) {
        const selectedZone = this.__zones[this.__zones.findIndex(zone => zone._id === this.selectedZoneId)]
        selectedZone.options = {...selectedZone.options, ...options}
        this.onZoneChange(true)
    }
}
