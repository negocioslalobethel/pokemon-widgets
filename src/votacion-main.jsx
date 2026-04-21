import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Votacion from './votacion.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Votacion />
  </StrictMode>,
)