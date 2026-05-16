import { useState } from 'react'
import { PL } from '../theme/precisionLens.js'
import { useToast } from '../context/ToastContext.jsx'

export default function NewsletterSection() {
  const [email, setEmail] = useState('')
  const { showToast } = useToast()

  const submit = (e) => {
    e.preventDefault()
    if (!email.trim()) {
      return
    }
    showToast('Thanks — you are on the list.', 'success')
    setEmail('')
  }

  return (
    <section className="relative overflow-hidden py-20 md:py-28" style={{ backgroundColor: PL.white }}>
      <div
        className="absolute inset-0 opacity-50"
        style={{
          background: `radial-gradient(ellipse 70% 50% at 70% 40%, ${PL.redMuted} 0%, transparent 55%), linear-gradient(135deg, ${PL.peach} 0%, ${PL.cream} 50%, ${PL.white} 100%)`,
        }}
      />
      <div className="relative z-10 mx-auto max-w-xl px-6 text-center md:px-10">
        <h2 className="text-3xl font-bold uppercase tracking-tight md:text-4xl" style={{ color: PL.navy }}>
          Engineering briefings
        </h2>
        <p className="mt-4 text-sm leading-relaxed" style={{ color: PL.muted }}>
          Early access to new systems, restocks, and calibration notes — signal only, no noise.
        </p>
        <form onSubmit={submit} className="mt-10 space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Professional email"
            className="w-full rounded-lg border border-slate-200 bg-[#FDF2F2] px-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/30"
            style={{ borderColor: PL.border }}
            required
          />
          <button
            type="submit"
            className="w-full rounded-lg py-3.5 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:opacity-95"
            style={{ backgroundColor: PL.red }}
          >
            Subscribe
          </button>
        </form>
      </div>
    </section>
  )
}
