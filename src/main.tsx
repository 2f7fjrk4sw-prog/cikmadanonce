import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { HelpPage } from './components/HelpPage.tsx'
import { PrivacyPage } from './components/PrivacyPage.tsx'

const pages: Record<string, ComponentType> = { '/gizlilik': PrivacyPage, '/yardim': HelpPage }
const Page = pages[window.location.pathname.replace(/\/$/, '')] ?? App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
