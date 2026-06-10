// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useState, useEffect, useMemo} from 'react'
import {Card, CardBody, Col, Spinner} from "reactstrap"

import ItemBlock from "./CompanyHeader/ItemBlock"
import ReportPopup from "../../report/components/ReportPopup"
import AuditPopup from "../../report/components/AuditPopup"

// ** Store & Actions
import CompanyApi from '../../../services/Company'

const getLinkPath = (key, companyId) => {
  switch (key) {
    case 'charging':
      return `/company/${companyId}/stations`
    case 'movementChunks':
      return `/company/${companyId}/movement`
    default:
      return `/${key}/list/${companyId}`
  }
}

const CompanyHeader = ({hasRobots, hasCarts, companyId}) => {
  const [objects, setObjects] = useState({})
  const [loading, setLoading] = useState(false)
  const [keys, setKeys] = useState([])

  const urlData = (logo) => {
    const data = Buffer.from(logo?.data || [], "binary").toString("base64")
    return `data:${logo?.type};base64,${data}`
  }

  const data = useMemo(() => ({
    ...objects,
    reports: null,
    audits: null
  }), [objects])

  useEffect(() => {
    const fetchLogoAndObjects = async () => {
      setLoading(true)
      try {
        const api = new CompanyApi(companyId)
        const objects = await api.objects()
        let keys = Object.keys(objects.data)

        if (hasCarts && !hasRobots) {
          keys = keys.map((item) => ((item !== 'workspaces' && item !== 'tasks' && item !== 'charging' && item !== 'taskTemplates') && item
            )).filter(element => Boolean(element))
        }

        keys.push(...['reports', 'audits'])

        setKeys(keys)
        setObjects(objects.data)
        // setLogo(urlData(await api.logo()))
      } finally {
        setLoading(false)
      }
    }

    fetchLogoAndObjects().catch(console.error)
  }, [companyId])

  return (
    <Card style={{ width: "100%", overflow: "auto", display: "flex"}}>
      <CardBody>
        <Col style={{ minHeight: 80}}>
          {loading ? <div className="mx-auto"><Spinner/></div> : (
            <div className="company-header">
              {
                keys.map((key) => {
                  switch (key) {
                  case 'reports':
                    return <ReportPopup hasRobots={hasRobots} key={key}/>
                  case 'audits':
                    return <AuditPopup key={key} companyId={companyId}/>
                  default:
                    return <ItemBlock key={key} data={{name: key, value: data[key]}} linkPath={getLinkPath(key, companyId)}/>
                  }
                })
              }
            </div>
            )}
        </Col>
      </CardBody>
    </Card>
  )
}

export default CompanyHeader
