import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../context/ToastContext.jsx'
import { humanTextError } from '../lib/formValidation.js'

import { PL } from '../theme/precisionLens.js'

const cyan = PL.red
const card = '#121212'
const muted = '#94A3B8'

function IconHeadset() {
  return (
    <svg className="h-6 w-6" style={{ color: cyan }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25h4.125m-4.125 3.75H12m-8.25 2.25h4.125m-4.125 3.75H9M3.375 5.25h17.25c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125H3.375A1.125 1.125 0 0 1 2.25 16.125v-9.75c0-.621.504-1.125 1.125-1.125Z" />
    </svg>
  )
}

function IconPhone() {
  return (
    <svg className="h-6 w-6" style={{ color: cyan }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
    </svg>
  )
}

function IconPin() {
  return (
    <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
    </svg>
  )
}

const inputCls =
  'mt-2 w-full rounded-lg border border-white/[0.08] px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-cyan-400/20'

export default function Support() {
  const { showToast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [inquiryType, setInquiryType] = useState('lens_calibration')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})

  const handleSubmit = (e) => {
    e.preventDefault()
    const next = {}
    const ne = humanTextError(name, 2)
    if (ne || !name.trim()) next.name = ne || 'Name is required.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Valid email is required.'
    }
    const me = humanTextError(message, 4)
    if (me || !message.trim() || message.trim().length < 8) {
      next.message = me || 'Please write at least a short sentence (not numbers only).'
    }
    if (/^[\d\s.,:;+\-*/_=]+$/.test(message.trim())) {
      next.message = 'Use words in your message, not only numbers.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      return
    }
    showToast('Thanks — your inquiry was received (demo).', 'info')
    setErrors({})
  }

  return (
    <div className="min-h-screen bg-black font-[Inter,system-ui,sans-serif] text-white">
      <main className="mx-auto max-w-7xl px-6 py-14 md:px-10 md:py-20">
        <header className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
            Connect with <span style={{ color: cyan }}>VisionSecur.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed md:text-lg" style={{ color: muted }}>
            Whether you&apos;re calibrating high-end sensors or seeking support for professional cinematography, our
            specialists are standing by to provide technical clarity.
          </p>
        </header>

        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div
              className="rounded-2xl border border-white/[0.06] p-8 md:p-10"
              style={{
                backgroundColor: card,
                borderTopWidth: '3px',
                borderTopColor: cyan,
              }}
            >
              <h2 className="text-xl font-semibold md:text-2xl">Direct Technical Inquiry</h2>

              <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="sup-name" className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Full name
                  </label>
                  <input
                    id="sup-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      if (errors.name) setErrors((x) => ({ ...x, name: undefined }))
                    }}
                    placeholder="Dr. Julian Vane"
                    className={inputCls}
                    style={{ backgroundColor: '#0d0d0f' }}
                  />
                  {errors.name ? <p className="mt-1 text-xs text-red-400">{errors.name}</p> : null}
                </div>
                <div>
                  <label htmlFor="sup-email" className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Email address
                  </label>
                  <input
                    id="sup-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (errors.email) setErrors((x) => ({ ...x, email: undefined }))
                    }}
                    placeholder="vane@visionsecur.tech"
                    className={inputCls}
                    style={{ backgroundColor: '#0d0d0f' }}
                  />
                  {errors.email ? <p className="mt-1 text-xs text-red-400">{errors.email}</p> : null}
                </div>
                <div>
                  <label htmlFor="sup-type" className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Inquiry type
                  </label>
                  <select
                    id="sup-type"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value)}
                    className={`${inputCls} cursor-pointer appearance-none bg-[#0d0d0f]`}
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2394a3b8'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 1rem center',
                      backgroundSize: '1.25rem',
                    }}
                  >
                    <option value="lens_calibration">Lens Calibration Support</option>
                    <option value="sensor">Sensor &amp; Integration</option>
                    <option value="warranty">Warranty &amp; RMA</option>
                    <option value="enterprise">Enterprise &amp; Fleet</option>
                    <option value="other">General Inquiry</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="sup-msg" className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Detailed message
                  </label>
                  <textarea
                    id="sup-msg"
                    rows={5}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value)
                      if (errors.message) setErrors((x) => ({ ...x, message: undefined }))
                    }}
                    placeholder="Please describe the optical requirements or technical challenge..."
                    className={`${inputCls} resize-y min-h-[140px]`}
                    style={{ backgroundColor: '#0d0d0f' }}
                  />
                  {errors.message ? <p className="mt-1 text-xs text-red-400">{errors.message}</p> : null}
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg py-4 text-sm font-bold uppercase tracking-[0.12em] text-black transition hover:brightness-105"
                  style={{ backgroundColor: cyan }}
                >
                  Dispatch inquiry
                </button>
              </form>
            </div>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="rounded-2xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-black/50">
                  <IconHeadset />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">Technical Support</h3>
                  <a href="mailto:support@visionsecur.tech" className="mt-2 block text-sm font-medium hover:underline" style={{ color: cyan }}>
                    support@visionsecur.tech
                  </a>
                  <p className="mt-2 text-xs" style={{ color: muted }}>
                    Response time: &lt; 4 hours
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-black/50">
                  <IconPhone />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">Direct Line</h3>
                  <p className="mt-2 text-sm font-medium text-white">+1 (888) OPTIC-PRC</p>
                  <p className="mt-2 text-xs" style={{ color: muted }}>
                    Mon–Fri: 08:00 — 20:00 EST
                  </p>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/[0.06]">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-60"
                style={{
                  backgroundImage:
                    'url(https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80)',
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/40" />
              <div className="relative p-6 pt-16 text-center md:p-8 md:pt-20">
                <div className="mb-4 flex justify-center">
                  <IconPin />
                </div>
                <span
                  className="inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-black"
                  style={{ backgroundColor: cyan }}
                >
                  Flagship Hub
                </span>
                <p className="mt-4 text-lg font-semibold text-white">Minato City, Tokyo</p>
                <p className="mt-1 text-sm" style={{ color: muted }}>
                  Precision Plaza, Level 42
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.06] p-6" style={{ backgroundColor: card }}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Global Hubs</h3>
              <ul className="mt-5 space-y-4 text-sm">
                <li className="flex flex-col gap-0.5 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0">
                  <span className="font-medium text-white">Berlin (EU Ops)</span>
                  <a href="mailto:ber@optic.tech" className="text-xs hover:underline" style={{ color: cyan }}>
                    ber@optic.tech
                  </a>
                </li>
                <li className="flex flex-col gap-0.5 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0">
                  <span className="font-medium text-white">New York (Americas)</span>
                  <a href="mailto:nyc@optic.tech" className="text-xs hover:underline" style={{ color: cyan }}>
                    nyc@optic.tech
                  </a>
                </li>
                <li className="flex flex-col gap-0.5">
                  <span className="font-medium text-white">Singapore (APAC)</span>
                  <a href="mailto:sg@optic.tech" className="text-xs hover:underline" style={{ color: cyan }}>
                    sg@optic.tech
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.06] px-6 py-12 md:px-10">
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {['About Us', 'Contact Us', 'Privacy Policy', 'Terms of Service', 'Shipping', 'Returns'].map((label) => (
            <Link
              key={label}
              to={label === 'About Us' ? '/about' : label === 'Contact Us' ? '/support' : '#'}
              className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/70 underline decoration-white/25 underline-offset-4 transition hover:decoration-white/50"
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-6 text-center text-[9px] font-medium uppercase tracking-[0.12em] text-white/35">
          © 2024 VisionSecur Digital Flagship. All rights reserved.
        </p>
      </footer>
    </div>
  )
}
