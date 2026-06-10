// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.

const statusToClassName = {
  info: 'light',
  error: 'danger',
  warning: 'warning',
  undefined: 'light',
  null: 'light'
}

export const RenderText = ({status, text}) => {
  return (
    <div className='d-flex justify-content-left align-items-center'>
      <p className={`text-${statusToClassName[status]} text-break`}>{text}</p>
    </div>
  )
}

