import { useEffect, useState } from 'react'
import { apiAdminServiceRequests, apiAdminUpdateServiceRequest } from '../api/adminApi.js'
import { useToast } from '../context/ToastContext.jsx'

const STATUSES = ['pending', 'in_progress', 'completed']

export default function AdminServiceRequests() {
  const { showToast } = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await apiAdminServiceRequests({ per_page: 100 })
      setRows(data)
    } catch (err) {
      showToast(err?.message || 'Failed to load service requests', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const updateStatus = async (id, status) => {
    try {
      const updated = await apiAdminUpdateServiceRequest(id, { status })
      setRows((prev) => prev.map((row) => (row.id === id ? updated : row)))
      showToast('Service request updated', 'success')
    } catch (err) {
      showToast(err?.message || 'Update failed', 'error')
    }
  }

  return (
    <div className="min-h-full bg-black px-6 py-8 text-white">
      <h1 className="text-2xl font-bold">Service Requests</h1>
      <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-[#121212]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-white/60">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Appointment</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-white/50" colSpan={4}>
                  Loading...
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-white/5">
                  <td className="px-4 py-3">
                    <p>{row.fullName}</p>
                    <p className="text-xs text-white/50">{row.email}</p>
                  </td>
                  <td className="px-4 py-3">{row.serviceType}</td>
                  <td className="px-4 py-3">{row.preferredAppointmentDate || '-'}</td>
                  <td className="px-4 py-3">
                    <select className="rounded border border-white/15 bg-black px-2 py-1" value={row.status} onChange={(e) => updateStatus(row.id, e.target.value)}>
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
