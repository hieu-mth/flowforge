import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {RecoveryBoundary} from './features/storage/RecoveryBoundary'
import {StorageGate} from './features/storage/StorageGate'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RecoveryBoundary><StorageGate><App /></StorageGate></RecoveryBoundary>
  </StrictMode>,
)
