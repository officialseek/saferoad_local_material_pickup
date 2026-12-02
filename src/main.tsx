import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import favicon from './assets/logos/svg/ikon-skiffer.svg'
import './index.css'
import App from './App.tsx'

const faviconLink =
  document.querySelector<HTMLLinkElement>("link[rel='icon']") ?? document.createElement('link')
faviconLink.rel = 'icon'
faviconLink.type = 'image/svg+xml'
faviconLink.href = favicon
document.head.appendChild(faviconLink)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
