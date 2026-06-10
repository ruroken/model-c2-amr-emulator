// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import { toast, Bounce } from 'react-toastify'

const NoNetworkConnection = () => {

    window.addEventListener("load", () => {
        // 1st, we set the correct status when the page loads
        // navigator.onLine ? toast.success('You are online', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"}) : toast.error('Internet Connection lost', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})

        // now we listen for network status changes
        window.addEventListener("online", () => {
            toast.success('You are online', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
        })

        window.addEventListener("offline", () => {
            toast.error('Internet connection lost', {transition: Bounce, hideProgressBar: true, autoClose: 2000, position: "top-center"})
        })
    })

  return ('')
}
export default NoNetworkConnection
