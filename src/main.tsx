import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { SettingsProvider } from '@/hooks/use-settings'
import { TooltipProvider } from '@/components/ui/tooltip'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </SettingsProvider>
  </StrictMode>,
)
