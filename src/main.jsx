import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { shopLoaded } from './store/useShop'
import './styles/index.css'

shopLoaded.then(() =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
