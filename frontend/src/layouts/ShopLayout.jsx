import { Outlet } from 'react-router-dom'
import CartHeader from '../components/CartHeader.jsx'
import ChatWidget from '../components/ChatWidget.jsx'
import ShopBottomNav from '../components/ShopBottomNav.jsx'
import { PL } from '../theme/precisionLens.js'

export default function ShopLayout() {
  return (
    <div
      className="flex min-h-screen flex-col font-[Inter,system-ui,sans-serif]"
      style={{ backgroundColor: '#ffffff', color: PL.navy }}
    >
      <CartHeader />
      <div className="relative z-0 flex w-full flex-1 flex-col pb-24 md:pb-0">
        <Outlet />
      </div>
      <ShopBottomNav />
      <ChatWidget />
    </div>
  )
}
