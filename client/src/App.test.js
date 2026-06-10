// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import ReactDOM from 'react-dom'
import App from './App'

it('renders without crashing', () => {
  const div = document.createElement('div')
  const root = ReactDOM.createRoot(div)
  root.render(<App />)
  root.unmount()
})
