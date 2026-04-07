import { Outlet } from 'react-router-dom'
import CartHeader from '../components/CartHeader.jsx'
import ChatWidget from '../components/ChatWidget.jsx'
import ShopBottomNav from '../components/ShopBottomNav.jsx'

export default function ShopLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-black font-[Inter,system-ui,sans-serif] text-white">
      <CartHeader />
      <div className="flex w-full flex-1 flex-col pb-24 md:pb-0">
        <Outlet />
      </div>
      <ShopBottomNav />
      <ChatWidget />
    </div>
  )
}
