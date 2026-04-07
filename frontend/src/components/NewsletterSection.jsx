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
    <section className="relative overflow-hidden bg-black py-20 md:py-28">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 70% 40%, rgba(220,38,38,0.15) 0%, transparent 50%), linear-gradient(135deg, #0a0a0a 0%, #000 40%, #111 100%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='30' cy='30' r='1.5' fill='%23fff'/%3E%3C/svg%3E")`,
        }}
      />
      <div className="relative z-10 mx-auto max-w-xl px-6 text-center md:px-10">
        <h2 className="text-3xl font-black uppercase tracking-tight text-white md:text-4xl">Stay in focus</h2>
        <p className="mt-4 text-sm leading-relaxed text-white/55">
          Join the community for early access to new glass, restocks, and technical briefings — no noise, only signal.
        </p>
        <form onSubmit={submit} className="mt-10 space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full rounded-lg border border-white/10 bg-white/[0.05] px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:border-white/20 focus:outline-none focus:ring-1 focus:ring-red-600/30"
            required
          />
          <button
            type="submit"
            className="w-full rounded-lg py-3.5 text-sm font-black uppercase tracking-[0.2em] text-white transition hover:brightness-110"
            style={{ backgroundColor: PL.red }}
          >
            Subscribe
          </button>
        </form>
      </div>
    </section>
  )
}
