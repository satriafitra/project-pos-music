import { Component, lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useRouteError } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import Loading from './components/Loading'
import Shell from './components/Shell'
import ShopShell from './components/ShopShell'
import Guard from './components/Guard'
import { PAGES, ROLES } from './lib/access'
import { useAccount } from './store/useAccount'
import { useTheme } from './store/useTheme'

const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const OpenStore = lazy(() => import('./pages/OpenStore'))
const Shop = lazy(() => import('./pages/shop/Shop'))
const Register = lazy(() => import('./pages/Register'))
const Overview = lazy(() => import('./pages/Overview'))
const Products = lazy(() => import('./pages/Products'))
const Sales = lazy(() => import('./pages/Sales'))
const Orders = lazy(() => import('./pages/Orders'))
const Promo = lazy(() => import('./pages/Promo'))
const Accounts = lazy(() => import('./pages/Accounts'))
const ProductPage = lazy(() => import('./pages/shop/ProductPage'))
const Basket = lazy(() => import('./pages/shop/Basket'))
const MyOrders = lazy(() => import('./pages/shop/MyOrders'))
const MyOrder = lazy(() => import('./pages/shop/MyOrder'))
const Profile = lazy(() => import('./pages/shop/Profile'))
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
      <a href="/" className="mt-5 inline-flex min-h-11 items-center rounded-ctl bg-pine px-4 font-semibold text-on-pine">
        Muat ulang aplikasi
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

const staff = (path, element) => ({
  path,
  element: (
    <Guard need={PAGES[path]} shift={path === '/kasir'}>
      {element}
    </Guard>
  ),
})
const buyer = (path, element) => ({ path, element: <Guard need="belanja">{element}</Guard> })

function Home() {
  const account = useAccount()
  return <Navigate to={account ? ROLES[account.role].home : '/'} replace />
}

const page = (element) => <Suspense fallback={<Loading />}>{element}</Suspense>

const router = createBrowserRouter([
  { path: '/', element: page(<Landing />), errorElement: <RouteBroken /> },
  { path: '/masuk', element: page(<Login />), errorElement: <RouteBroken /> },
  { path: '/daftar', element: page(<Login joining />), errorElement: <RouteBroken /> },
  { ...staff('/buka-kasir', page(<OpenStore />)), errorElement: <RouteBroken /> },
  {
    path: '/kredit-foto',
    element: page(<PhotoCredits />),
    errorElement: <RouteBroken />,
  },
  {
    path: '/toko',
    element: <ShopShell />,
    errorElement: <RouteBroken />,
    children: [
      { index: true, element: <Shop /> },
      { path: 'barang/:id', element: <ProductPage /> },
      buyer('keranjang', <Basket />),
      { path: 'checkout', element: <Navigate to="/toko/keranjang" replace /> },
      buyer('pesanan', <MyOrders />),
      buyer('pesanan/:no', <MyOrder />),
      buyer('akun', <Profile />),
      { path: '*', element: <Navigate to="/toko" replace /> },
    ],
  },
  {
    element: <Shell />,
    errorElement: <RouteBroken />,
    children: [
      staff('/kasir', <Register />),
      staff('/pesanan', <Orders />),
      staff('/ringkasan', <Overview />),
      staff('/produk', <Products />),
      staff('/transaksi', <Sales />),
      staff('/servis', <Service />),
      staff('/pelanggan', <Customers />),
      staff('/laporan', <Reports />),
      staff('/shift', <Shift />),
      staff('/promo', <Promo />),
      staff('/akun', <Accounts />),
      staff('/pengaturan', <Settings />),
    ],
  },
  { path: '*', element: <Home /> },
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
