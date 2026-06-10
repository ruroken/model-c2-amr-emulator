// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect} from 'react'

// ** Core Layout Import
// !Do not remove the Layout import
import Layout from '@layouts/VerticalLayout'
import { getUserData } from '@utils'

// ** Menu Items Array
import navigation from '@src/navigation/vertical'
import QuasiFooter from './footer'
import QuasiNavbar from './navbar'
import themeConfig from '@configs/themeConfig'


import { useDispatch } from 'react-redux'
import { handleMenuHidden, handleContentWidth, handleNavbarType } from '@store/layout'


const VerticalLayout = props => {
  // const [menuData, setMenuData] = useState([])

  // ** For ServerSide navigation
  // useEffect(() => {
  //   axios.get(URL).then(response => setMenuData(response.data))
  // }, [])
  const dispatch = useDispatch()
  // ** For ServerSide navigation
  useEffect(() => {
    const user = getUserData()
    if (user?.role !== 'admin') {
      dispatch(handleMenuHidden(true))
      dispatch(handleContentWidth('full'))
      //dispatch(handleNavbarType('floating'))
    } else {
      dispatch(handleMenuHidden(themeConfig.layout.menu.isHidden))
      dispatch(handleContentWidth(themeConfig.layout.contentWidth))
    }
  //   axios.get(URL).then(response => setMenuData(response.data))
  }, [])

  return (
    <Layout menuData={navigation} footer={<QuasiFooter />} navbar={QuasiNavbar}  {...props}>
      {props.children}
    </Layout>
  )
}

export default VerticalLayout
