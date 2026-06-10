// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import axios from "axios"
import { BaseService } from "./index"


export default class Report extends BaseService {
  static collection = 'reports'

    async downloadReport({url, query, filename}) {
        return await axios.get(this.constructUrl(url), {
          responseType: "blob",
          params: query
        })
            .then((response) => {
              const url = window.URL.createObjectURL(
                  new Blob([response.data], {
                    type: response.headers["content-type"]
                  })
              )

              const link = document.createElement("a")
              link.href = url
              link.setAttribute("download", filename)
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
                return ''
            })
            .catch((error) => {
              return error.response.statusText
            })
    }

  task(params) {
    const config = this.constructor.constructConfig({params})
    return axios.get(this.constructUrl('task'), config)
  }

  movement(params) {
    const config = this.constructor.constructConfig({params})
    return axios.get(this.constructUrl('movement'), config)
  }

  charging(params) {
    const config = this.constructor.constructConfig({params})
    return axios.get(this.constructUrl('charging'), config)
  }

  productivity(params) {
    const config = this.constructor.constructConfig({params})
    return axios.get(this.constructUrl('productivity'), config)
  }

  maintenance(params) {
    const config = this.constructor.constructConfig({params})
    return axios.get(this.constructUrl('maintenance'), config)
  }

}
