import { Navigate, Outlet } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import ClientHubSidebar from '../components/ClientHubSidebar.jsx'

const bg = '#0d1117'

export default function ClientHubLayout() {
  const { isLoggedIn, profile } = useClientAccount()

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: '/account' }} />
  }

  return (
    <div className="flex min-h-full font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: bg }}>
      <ClientHubSidebar tierLabel={`${profile?.tier ?? 'Professional'} tier`} />
      <div className="min-w-0 flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  )
}
