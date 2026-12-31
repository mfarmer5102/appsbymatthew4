import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/jersey-10/latin.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import './index.css'
import App from './App.jsx'

// A deployed page arrives already drawn, with the data it was drawn from (scripts/prerender.js).
// React draws it again from that data and swaps it in whole, rather than hydrating, so the
// first render is free to depend on the visitor's theme, admin mode or filters.
const savedData = document.getElementById('saved-portfolio')
const saved = savedData ? JSON.parse(savedData.textContent) : null

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App saved={saved} />
    </BrowserRouter>
  </StrictMode>,
)
