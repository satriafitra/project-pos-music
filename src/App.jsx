import { Component, lazy } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useRouteError } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Shell from './components/Shell'
import { useTheme } from './store/useTheme'
import OpenStore from './pages/OpenStore'
import Register from './pages/Register'

const Overview = lazy(() => import('./pages/Overview'))
const Products = lazy(() => import('./pages/Products'))
const Sales = lazy(() => import('./pages/Sales'))
const Service = lazy(() => import('./pages/Service'))
const Customers = lazy(() => import('./pages/Customers'))
const Reports = lazy(() => import('./pages/Reports'))
const Shift = lazy(() => import('./pages/Shift'))
const Settings = lazy(() => import('./pages/Settings'))
const PhotoCredits = lazy(() => import('./pages/PhotoCredits'))

function Broken({ message }) {
  return (
    <main className="mx-auto max-w-lg px-5 py-20">
      <h1 className="wide text-3xl">Halaman ini berhenti bekerja</h1>
      <p className="mt-3">Data penjualan Anda tetap tersimpan di browser ini. Muat ulang untuk mencoba lagi.</p>
      <p className="mt-3 rounded-ctl bg-sunken p-3 text-sm [overflow-wrap:anywhere]">{message}</p>
      <a href="/kasir" className="mt-5 inline-flex min-h-11 items-center rounded-ctl bg-pine px-4 font-semibold text-on-pine">
        Muat ulang kasir
      </a>
    </main>
  )
}

function RouteBroken() {
  const error = useRouteError()
  return <Broken message={error?.message ?? 'Kesalahan tidak dikenal'} />
}

class Boundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    return this.state.error ? <Broken message={this.state.error.message} /> : this.props.children
  }
}

const router = createBrowserRouter([
  { path: '/', element: <OpenStore />, errorElement: <RouteBroken /> },
  {
    element: <Shell />,
    errorElement: <RouteBroken />,
    children: [
      { path: '/kasir', element: <Register /> },
      { path: '/ringkasan', element: <Overview /> },
      { path: '/produk', element: <Products /> },
      { path: '/transaksi', element: <Sales /> },
      { path: '/servis', element: <Service /> },
      { path: '/pelanggan', element: <Customers /> },
      { path: '/laporan', element: <Reports /> },
      { path: '/shift', element: <Shift /> },
      { path: '/pengaturan', element: <Settings /> },
      { path: '/kredit-foto', element: <PhotoCredits /> },
      { path: '*', element: <Navigate to="/kasir" replace /> },
    ],
  },
])

export default function App() {
  useTheme()
  return (
    <Boundary>
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
      </MotionConfig>
    </Boundary>
  )
}
