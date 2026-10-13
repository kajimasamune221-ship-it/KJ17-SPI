import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { routes } from './App'
import { setupPWA } from './pwa'
import './index.css'

setupPWA()

// BASE_PATH（vite.config.ts）でサブパス配信したときも画面の URL がそろうよう basename を合わせる。
// 末尾の / は残す（'/spi' だとホームが /spi になり、Service Worker の範囲 /spi/ の外に出てオフラインで開けない）
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
