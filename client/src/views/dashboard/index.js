// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useSelector} from "react-redux"
import { CompanyDash } from "./company"

const Dashboards = () => {
  const {userData} = useSelector(state => state.auth)

  return (
    <>
      <div>
        <CompanyDash companyId={userData?.company?._id}/>
      </div>
    </>
  )
}

export default Dashboards
