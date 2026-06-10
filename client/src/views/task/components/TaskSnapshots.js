// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useState} from "react"
import {Bounce, toast} from "react-toastify"
import {Card, CardText, CardTitle, Col, Row} from "reactstrap"
import {useSelector} from "react-redux"

import Task from "../../../services/Task"
import {formatDateTime} from "../../../utility/Utils"
import Snapshot from "../../../services/Snapshot"
import LoadingSpinner from "../../../@core/components/spinner/Loading-spinner"


const SnapshotItem = ({snapshot}) => {
  const [image, setImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const { userData: { settings } } = useSelector(state => state.auth)

  const getImage = async () => {
    setLoading(true)
    try {
      const res = await new Snapshot(snapshot._id).getImage()
      setImage(res.data)
    } catch (error) {
      setImage(null)
      toast.error(error || 'Error', { transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getImage()
  }, [snapshot])

  return (
    <Card className="pt-1">
      <CardTitle tag='h4'>{formatDateTime(snapshot.date, settings.dateFormat, settings.timeFormat)}</CardTitle>
      {loading ? <LoadingSpinner /> : !!image && <img src={`data:${image.type};base64,${image.data}`} className="img-fluid" alt="Snapshot" />}
      <CardTitle tag="h5" className="mt-1">{snapshot.tag}</CardTitle>
    </Card>
  )
}

const TaskSnapshots = ({ snapshotsData, loading }) => {

  return (
   <Row>
     {loading ? <LoadingSpinner /> : (
       snapshotsData.snapshots.map(snapshot => <SnapshotItem snapshot={snapshot} key={snapshot._id} />)
     )}
   </Row>
  )
}

export default TaskSnapshots
