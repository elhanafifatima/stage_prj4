import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGetClientServiceRequests } from '../api/clientApi.js'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { PL } from '../theme/precisionLens.js'

const accent = PL.red
const card = PL.white
const muted = PL.muted

const SERVICE_LABELS = {
  camera_installation: 'Camera installation',
  camera_repair: 'Camera repair',
  installation: 'Camera installation (legacy)',
  repair_maintenance: 'Camera repair / maintenance (legacy)',
  security_consultation: 'Security consultation (legacy)',
}

function formatDate(iso) {
  if (!iso) {
    return '—'
  }
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso))
  } catch {
    return iso
  }
}

function serviceLabel(type) {
  return SERVICE_LABELS[type] || type || '—'
}

export default function AccountServiceRequests() {
  const { profile } = useClientAccount()
  const { showToast } = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    if (!profile?.id) {
      setLoading(false)
      return () => {
        cancelled = true
      }
    }
    ;(async () => {
      try {
        const data = await apiGetClientServiceRequests(profile.id)
        if (!cancelled) {
          setRows(Array.isArray(data) ? data : [])
        }
      } catch (err) {
        if (!cancelled) {
          showToast(err?.message || 'Could not load service requests', 'error')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [profile?.id])

  return (
    <div className="min-h-full px-6 py-10 lg:px-10" style={{ backgroundColor: PL.white, color: PL.navy }}>
      <h1 className="text-2xl font-bold">Service requests</h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        Track camera installation and repair requests you submitted. New requests:{' '}
        <Link to="/services" className="font-medium underline" style={{ color: accent }}>
          Services
        </Link>
        .
      </p>

      {loading ? (
        <p className="mt-8 text-sm" style={{ color: muted }}>
          Loading…
        </p>
      ) : rows.length === 0 ? (
        <div className="mt-10 rounded-xl border p-10 text-center shadow-sm" style={{ backgroundColor: card, borderColor: PL.border }}>
          <p className="text-sm" style={{ color: muted }}>
            No requests yet.{' '}
            <Link to="/services" className="font-medium underline" style={{ color: accent }}>
              Request installation or repair
            </Link>
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl border p-5 shadow-sm md:p-6" style={{ backgroundColor: card, borderColor: PL.border }}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">{serviceLabel(r.serviceType)}</p>
                  <p className="mt-1 text-xs" style={{ color: muted }}>
                    {formatDate(r.createdAt)} · Preferred: {r.preferredAppointmentDate || '—'}
                  </p>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide"
                  style={{ backgroundColor: PL.peachSidebar, color: PL.navy }}
                >
                  {r.status || 'pending'}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-700">{r.description}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
