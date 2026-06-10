// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
// ** Icons Import
//import { Heart } from 'react-feather'

const QuasiFooter = () => {
  return (
    <div className='d-flex justify-content-between'>
      <p className='clearfix mb-0'>
      <span className='float-md-start d-block d-md-inline-block mt-25'>
        COPYRIGHT © {new Date().getFullYear()}{' '}
        <a href='https://quasi.ai' target='_blank' rel='noopener noreferrer'>
          Quasi Inc
        </a>
        <span className='d-none d-sm-inline-block'>, All rights Reserved</span>
      </span>
      </p>

      <div>
        <a className='mx-3' href='/assets/files/tou.html' target='_blank' rel='noopener noreferrer'>
          Terms of Use
        </a>
        <a href='/assets/files/privacy.html' target='_blank' rel='noopener noreferrer'>
          Privacy Policy
        </a>
      </div>
    </div>
  )
}

export default QuasiFooter
