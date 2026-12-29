import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { noteArrival } from './lib/arrival'
import { registerServiceWorker } from './lib/registerServiceWorker'
import { tidiedAddress } from './lib/sharedLinks'

noteArrival(window.location)
const address = tidiedAddress(window.location)
if (address) window.history.replaceState(window.history.state, '', address)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD) registerServiceWorker()
