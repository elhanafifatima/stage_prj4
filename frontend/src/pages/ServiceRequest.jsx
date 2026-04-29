import { useState } from 'react'
import { apiCreateServiceRequest } from '../api/clientApi.js'
import { useToast } from '../context/ToastContext.jsx'

const SERVICE_OPTIONS = [
  { value: 'installation', label: 'Camera installation' },
  { value: 'repair_maintenance', label: 'Camera repair / maintenance' },
  { value: 'security_consultation', label: 'Security consultation' },
]

export default function ServiceRequest() {
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    serviceType: 'installation',
    description: '',
    preferredAppointmentDate: '',
  })

  const onChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await apiCreateServiceRequest(form)
      showToast('Service request submitted successfully.', 'success')
      setForm({
        fullName: '',
        email: '',
        phone: '',
        address: '',
        serviceType: 'installation',
        description: '',
        preferredAppointmentDate: '',
      })
    } catch (err) {
      showToast(err?.message || 'Could not submit request.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-black px-6 py-10 text-white">
      <div className="mx-auto max-w-3xl rounded-xl border border-white/10 bg-[#121212] p-6 md:p-8">
        <h1 className="text-2xl font-bold">Technical Service Request</h1>
        <p className="mt-2 text-sm text-white/60">Book installation, maintenance, or a security consultation.</p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <input className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" placeholder="Full name" value={form.fullName} onChange={(e) => onChange('fullName', e.target.value)} />
          <input className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" placeholder="Email" type="email" value={form.email} onChange={(e) => onChange('email', e.target.value)} />
          <input className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => onChange('phone', e.target.value)} />
          <input className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" placeholder="Address" value={form.address} onChange={(e) => onChange('address', e.target.value)} />
          <select className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" value={form.serviceType} onChange={(e) => onChange('serviceType', e.target.value)}>
            {SERVICE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <textarea className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" rows={4} placeholder="Describe your request" value={form.description} onChange={(e) => onChange('description', e.target.value)} />
          <input className="w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm" type="date" value={form.preferredAppointmentDate} onChange={(e) => onChange('preferredAppointmentDate', e.target.value)} />
          <button disabled={busy} className="w-full rounded-lg bg-red-600 py-3 text-sm font-bold uppercase">
            {busy ? 'Submitting...' : 'Submit request'}
          </button>
        </form>
      </div>
    </div>
  )
}
