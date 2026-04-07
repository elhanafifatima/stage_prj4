import { useState } from 'react'
import { Link } from 'react-router-dom'

import { PL } from '../theme/precisionLens.js'

const cyan = PL.red
const bgPage = '#0a0a0a'
const cardBg = '#141414'
const navyText = '#0c1929'

function LensDecor({ className }) {
  return (
    <div
      className={`pointer-events-none fixed overflow-hidden rounded-full opacity-[0.14] blur-3xl ${className}`}
      style={{
        backgroundImage: "url('/login-hero.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    />
  )
}

function IconEnvelope() {
  return (
    <svg className="h-5 w-5 shrink-0 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
    </svg>
  )
}

function IconEncrypted() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-black/50">
      <svg className="h-6 w-6" style={{ color: cyan }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 2.25h3m-4.5 0h6A2.25 2.25 0 0 1 15.75 4.5v15a2.25 2.25 0 0 1-2.25 2.25h-6A2.25 2.25 0 0 1 5.25 19.5v-15A2.25 2.25 0 0 1 7.5 2.25Z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9.5 12.5 1.25 1.25 2.75-2.75" />
      </svg>
    </div>
  )
}

function IconSupport() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-black/50">
      <svg className="h-6 w-6" style={{ color: cyan }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25h4.125m-4.125 3.75H12m-8.25 2.25h4.125m-4.125 3.75H9M3.375 5.25h17.25c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125H3.375A1.125 1.125 0 0 1 2.25 16.125v-9.75c0-.621.504-1.125 1.125-1.125Z" />
      </svg>
    </div>
  )
}

export default function ForgotPassword() {
  const [email, setEmail] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
  }

  return (
    <div
      className="relative min-h-screen overflow-x-hidden px-4 py-12 pb-32 font-[Inter,system-ui,sans-serif] sm:px-6 sm:py-16"
      style={{ backgroundColor: bgPage }}
    >
      <LensDecor className="left-[-18%] top-[-12%] h-[min(90vw,520px)] w-[min(90vw,520px)]" />
      <LensDecor className="bottom-[-15%] right-[-14%] h-[min(85vw,480px)] w-[min(85vw,480px)]" />

      <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center">
        <Link to="/" className="mb-10 flex items-center gap-3">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: cyan }} aria-hidden />
          <span className="text-xl font-bold tracking-tight text-white">VisionSecur</span>
        </Link>

        <div
          className="w-full rounded-2xl border border-white/[0.06] px-6 py-8 shadow-2xl sm:px-10 sm:py-10"
          style={{ backgroundColor: cardBg }}
        >
          <h1 className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">Forgot Password</h1>
          <p className="mx-auto mt-4 max-w-sm text-center text-sm leading-relaxed text-white/50">
            Enter your email address and we&apos;ll send you instructions to reset your password. Professional clarity,
            regained.
          </p>

          <form className="mt-8" onSubmit={handleSubmit}>
            <label
              htmlFor="forgot-email"
              className="mb-2 block text-center text-[10px] font-bold uppercase tracking-[0.25em]"
              style={{ color: cyan }}
            >
              Registered email
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/35 px-4 py-3.5 backdrop-blur-sm transition focus-within:border-white/20">
              <IconEnvelope />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold uppercase tracking-[0.12em] transition hover:brightness-105"
              style={{ backgroundColor: cyan, color: navyText }}
            >
              Send reset link
              <span className="text-lg font-bold leading-none" aria-hidden>
                →
              </span>
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link to="/login" className="text-sm text-white/50 transition hover:text-white/80">
              ← Back to Login
            </Link>
          </div>
        </div>

        <div className="mt-12 grid w-full max-w-lg gap-6 sm:grid-cols-2 sm:gap-8">
          <div className="flex gap-4">
            <IconEncrypted />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">Encrypted</p>
              <p className="mt-1 text-xs leading-relaxed text-white/45">All reset requests are protected by end-to-end encryption.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <IconSupport />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">Support</p>
              <p className="mt-1 text-xs leading-relaxed text-white/45">Need help? Our technician team is available 24/7.</p>
            </div>
          </div>
        </div>
      </div>

      <footer className="absolute bottom-0 left-0 right-0 px-6 py-8">
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {['About Us', 'Contact Us', 'Privacy Policy', 'Terms of Service'].map((label) => (
            <a
              key={label}
              href="#"
              className="text-[10px] font-bold uppercase tracking-[0.15em] text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white/60"
            >
              {label}
            </a>
          ))}
        </nav>
        <p className="mt-4 text-center text-[9px] font-medium uppercase tracking-[0.12em] text-white/40">
          © 2024 VisionSecur Digital Flagship. All rights reserved.
        </p>
      </footer>
    </div>
  )
}
