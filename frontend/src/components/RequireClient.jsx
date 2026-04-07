import { Navigate, useLocation } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'

export default function RequireClient({ children }) {
  const { isLoggedIn } = useClientAccount()
  const location = useLocation()

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}
