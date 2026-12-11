import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Card styles load before Tailwind, as in the prototype: their reset (all:revert) must not beat utility classes.
import './screens/events/manual/player-cards/player-cards.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
