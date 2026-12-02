import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/syne'
import '@fontsource-variable/onest'
import './styles.css'

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Production HTML is prerendered (readable without JavaScript), so hydrate it. Dev renders fresh.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
