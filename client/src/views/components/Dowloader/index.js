// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import React, { useEffect, useState } from "react"
import "./index.css"
import { Card, CardHeader, Progress } from 'reactstrap'
import { CheckCircle } from "react-feather"
import axios from "axios"
import { v4 as uuid } from "uuid"


const Downloader = ({ files = [], remove }) => {
  //console.log(files)
  return (
    <div className="downloader">
      <Card>
        <ul className="list-group list-group-flush">
          {files.map((file, idx) => (
            <DownloadItem
              key={idx}
              removeFile={() => remove(file.downloadId)}
              {...file}
            />
          ))}
        </ul>
      </Card>
    </div>
  )
}

export const DownloadItem = ({ name, file, filename, removeFile }) => {
  const [downloadInfo, setDownloadInfo] = useState({
    progress: 0,
    completed: false,
    total: 0,
    loaded: 0
  })

  useEffect(() => {
    const options = {
      onDownloadProgress: (progressEvent) => {
        const { loaded, total } = progressEvent

        setDownloadInfo({
          progress: Math.floor((loaded * 100) / total),
          loaded,
          total,
          completed: false
        })
      }
    }

    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/pdf',
      'text/csv',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/svg+xml'
    ]
    const maxSize = 10 * 1024 * 1024 // 10MB

    axios.get(file, {
      responseType: "blob",
      ...options
    }).then(function (response) {
      //console.log(response)

      if (!allowedTypes.includes(response.headers["content-type"])) {
        throw new Error('File type not allowed')
      }

      if (response.data.size > maxSize) {
        throw new Error('File too large')
      }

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

      setDownloadInfo((info) => ({
        ...info,
        completed: true
      }))

      setTimeout(() => {
        removeFile()
      }, 4000)
    })
  }, [])

  const formatBytes = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`

  return (
    <li className="list-group-item">
      <div className="row">
        <div className="col-12 d-flex">
          <div className="d-inline font-weight-bold text-truncate">{name || filename}</div>
          <div className="d-inline ms-2">
            <small>
              {downloadInfo.loaded > 0 && (
                <>
                  <span className="text-success">
                    {formatBytes(downloadInfo.loaded)}
                  </span>
                  / {formatBytes(downloadInfo.total)}
                </>
              )}

              {downloadInfo.loaded === 0 && <>Initializing...</>}
            </small>
          </div>
          <div className="d-inline ms-2 ms-auto">
            {downloadInfo.completed && (
              <span className="text-success">
                Completed <CheckCircle />
              </span>
            )}
          </div>
        </div>
        <div className="col-12 mt-2">
          <Progress
            variant="success"
            value={downloadInfo.progress}
            striped={true}
          >{`${downloadInfo.progress}%`}</Progress>
        </div>
      </div>
    </li>
  )
}

export const useFileDownloader = () => {
  const [files, setFiles] = useState(() => [])

  const download = (file) => setFiles((fileList) => [...fileList, {...file, downloadId: uuid() }])

  const remove = (removeId) => setFiles((files) => [...files.filter((file) => file.downloadId !== removeId)])

  return [
    (e) => download(e),
    files.length > 0 ? (
      <Downloader files={files} remove={(e) => remove(e)} />
    ) : null
  ]
}
