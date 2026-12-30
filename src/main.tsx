import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PrivacyPage } from './components/PrivacyPage.tsx'

const isPrivacy = window.location.pathname.replace(/\/$/, '') === '/gizlilik'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isPrivacy ? <PrivacyPage /> : <App />}
  </StrictMode>,
)
