import { Outlet } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar.jsx'
import AdminTopBar from '../components/AdminTopBar.jsx'

const bg = '#000000'

export default function AdminLayout() {
  return (
    <div className="flex min-h-screen font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: bg }}>
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminTopBar />
        <div className="min-h-0 flex-1 overflow-auto">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
