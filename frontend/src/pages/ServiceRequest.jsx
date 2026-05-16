import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiCreateServiceRequest } from '../api/clientApi.js'
import { useToast } from '../context/ToastContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { BRAND, PL } from '../theme/precisionLens.js'

const SERVICE_OPTIONS = [
  { value: 'camera_installation', label: 'Camera installation' },
  { value: 'camera_repair', label: 'Camera repair' },
]

const inputCls =
  'mt-1 w-full rounded-lg border px-4 py-3 text-sm outline-none transition focus:ring-2'
const labelCls = 'block text-[10px] font-bold uppercase tracking-[0.14em]'

export default function ServiceRequest() {
  const { showToast } = useToast()
  const { isLoggedIn } = useClientAccount()
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    serviceType: 'camera_installation',
    description: '',
    preferredAppointmentDate: '',
  })

  const onChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.phone.trim()) {
      showToast('Phone is required.', 'error')
      return
    }
    if (!form.address.trim()) {
      showToast('Site address is required.', 'error')
      return
    }
    if (!form.preferredAppointmentDate) {
      showToast('Please choose a preferred appointment date.', 'error')
      return
    }
    if (form.description.trim().length < 8) {
      showToast('Please add a bit more detail in the description (at least 8 characters).', 'error')
      return
    }
    setBusy(true)
    try {
      await apiCreateServiceRequest(form)
      showToast('Service request submitted. Our team will contact you shortly.', 'success')
      setForm({
        fullName: '',
        email: '',
        phone: '',
        address: '',
        serviceType: 'camera_installation',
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
    <div className="min-h-screen font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: PL.cream, color: PL.navy }}>
      <div className="border-b px-6 py-6 md:px-10" style={{ borderColor: PL.border, backgroundColor: PL.white }}>
        <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: PL.muted }}>
              {BRAND.storeName}
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Field services</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed" style={{ color: PL.muted }}>
              Request on-site camera installation or camera repair. Submissions go to our operations team; you can track status from your account.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 self-start sm:flex-row sm:items-center">
            {isLoggedIn ? (
              <Link
                to="/account/services"
                className="rounded-lg border px-4 py-2 text-center text-xs font-bold uppercase tracking-wider transition hover:opacity-90"
                style={{ borderColor: PL.border, color: PL.navy }}
              >
                My requests
              </Link>
            ) : null}
            <Link
              to="/catalog"
              className="rounded-lg border px-4 py-2 text-center text-xs font-bold uppercase tracking-wider transition hover:opacity-90"
              style={{ borderColor: PL.border, color: PL.navy }}
            >
              Back to catalog
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-6 py-10 md:px-10 md:py-14">
        <div className="rounded-2xl border bg-white p-6 shadow-sm md:p-10" style={{ borderColor: PL.border }}>
          <form className="space-y-5" onSubmit={onSubmit}>
            <div>
              <label className={labelCls} style={{ color: PL.muted }}>
                Full name
              </label>
              <input
                required
                className={inputCls}
                style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                placeholder="Your name"
                value={form.fullName}
                onChange={(e) => onChange('fullName', e.target.value)}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelCls} style={{ color: PL.muted }}>
                  Email
                </label>
                <input
                  required
                  type="email"
                  className={inputCls}
                  style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => onChange('email', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls} style={{ color: PL.muted }}>
                  Phone <span style={{ color: PL.red }}>*</span>
                </label>
                <input
                  required
                  className={inputCls}
                  style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                  placeholder="+212 …"
                  value={form.phone}
                  onChange={(e) => onChange('phone', e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={labelCls} style={{ color: PL.muted }}>
                Site address <span style={{ color: PL.red }}>*</span>
              </label>
              <input
                required
                className={inputCls}
                style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                placeholder="Street, city, country"
                value={form.address}
                onChange={(e) => onChange('address', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} style={{ color: PL.muted }}>
                Service type
              </label>
              <select
                className={inputCls}
                style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                value={form.serviceType}
                onChange={(e) => onChange('serviceType', e.target.value)}
              >
                {SERVICE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} style={{ color: PL.muted }}>
                Description
              </label>
              <textarea
                required
                rows={4}
                className={inputCls}
                style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                placeholder="Equipment, access constraints, preferred time window…"
                value={form.description}
                onChange={(e) => onChange('description', e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} style={{ color: PL.muted }}>
                Preferred appointment date <span style={{ color: PL.red }}>*</span>
              </label>
              <input
                required
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                className={inputCls}
                style={{ borderColor: PL.border, color: PL.navy, ['--tw-ring-color']: `${PL.red}33` }}
                value={form.preferredAppointmentDate}
                onChange={(e) => onChange('preferredAppointmentDate', e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:opacity-95 disabled:opacity-50"
              style={{ backgroundColor: PL.red }}
            >
              {busy ? 'Submitting…' : 'Submit request'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
