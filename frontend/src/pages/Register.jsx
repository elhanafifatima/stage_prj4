import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { humanTextError } from '../lib/formValidation.js'

import { PL } from '../theme/precisionLens.js'

const cyan = PL.red
const inputBg = '#1E1E21'
const muted = '#94A3B8'

function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg className="h-5 w-5 shrink-0 text-white" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.62-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.87 4.67 2.913 4.71-.034.11-.487 1.67-1.43 3.38z" />
    </svg>
  )
}

const inputClass =
  'w-full rounded-lg border border-white/[0.06] px-4 py-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-cyan-400/25'

export default function Register() {
  const navigate = useNavigate()
  const { registerAccount } = useClientAccount()
  const { showToast } = useToast()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) {
      return
    }
    const nameErr = humanTextError(fullName, 2)
    if (nameErr || !fullName.trim()) {
      showToast(nameErr || 'Please enter your full name.', 'error')
      return
    }
    if (!email.trim()) {
      showToast('Please enter your email.', 'error')
      return
    }
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      showToast('Please enter a valid email address.', 'error')
      return
    }
    if (password !== confirm) {
      showToast('Passwords do not match.', 'error')
      return
    }
    if (!agreed) {
      showToast('Please accept the terms to continue.', 'error')
      return
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await registerAccount(fullName.trim(), normalizedEmail, password)
      showToast('Account ready — welcome to your hub.', 'success')
      navigate('/account')
    } catch (err) {
      showToast(err?.message || 'Could not create account.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-black font-[Inter,system-ui,sans-serif] text-white">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Left */}
        <div className="relative min-h-[46vh] overflow-hidden lg:min-h-screen lg:w-1/2">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/register-hero.png')" }} />
          <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-black/55 to-black" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/50" />

          <Link to="/" className="absolute left-6 top-6 text-lg font-bold tracking-tight text-white md:left-10 md:top-8">
            VisionSecur
          </Link>

          <div className="absolute bottom-16 left-6 right-6 max-w-xl md:bottom-14 md:left-10 md:right-auto lg:bottom-16">
            <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: cyan }}>
              The digital flagship
            </p>
            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white md:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
              Capture clarity in every frame.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed md:text-base" style={{ color: muted }}>
              Join the global elite of visual professionals and security experts. Access precision tools designed for the
              dark.
            </p>

            <div className="mt-12 grid max-w-md grid-cols-2 gap-8 border-t border-white/10 pt-10">
              <div>
                <p className="text-3xl font-bold tracking-tight text-white md:text-4xl">24/7</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                  Global support
                </p>
              </div>
              <div>
                <p className="text-3xl font-bold tracking-tight text-white md:text-4xl">0.01ms</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                  Sensor latency
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="flex flex-1 flex-col px-6 py-12 pb-28 lg:justify-center lg:px-12 lg:py-16 lg:pb-20">
          <div className="mx-auto w-full max-w-[480px]">
            <h1 className="text-3xl font-bold tracking-tight text-white">Create Account</h1>
            <p className="mt-2 text-sm" style={{ color: muted }}>
              Elevate your vision today.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-3">
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-medium text-white transition hover:brightness-110"
                style={{ backgroundColor: inputBg }}
              >
                <GoogleMark />
                Google
              </button>
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-lg py-3.5 text-sm font-medium text-white transition hover:brightness-110"
                style={{ backgroundColor: inputBg }}
              >
                <AppleMark />
                Apple
              </button>
            </div>

            <div className="my-10 flex items-center gap-4">
              <div className="h-px flex-1 bg-white/10" />
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                Or register with email
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="reg-name" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder="E.g. Marcus Thorne"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputClass}
                  style={{ backgroundColor: inputBg }}
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="m.thorne@visionsecur.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  style={{ backgroundColor: inputBg }}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-pass" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Password
                  </label>
                  <input
                    id="reg-pass"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    style={{ backgroundColor: inputBg }}
                  />
                </div>
                <div>
                  <label htmlFor="reg-confirm" className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Confirm
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={inputClass}
                    style={{ backgroundColor: inputBg }}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug" style={{ color: muted }}>
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20"
                  style={{ accentColor: cyan }}
                />
                <span>
                  I agree to the{' '}
                  <a href="#" className="font-medium hover:underline" style={{ color: cyan }}>
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="#" className="font-medium hover:underline" style={{ color: cyan }}>
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg py-4 text-sm font-bold uppercase tracking-[0.12em] text-black transition hover:brightness-110 disabled:opacity-60"
                style={{ backgroundColor: cyan }}
              >
                {submitting ? 'Creating account…' : 'Initialize account'}
              </button>
            </form>

            <p className="mt-8 text-center text-sm" style={{ color: muted }}>
              Already part of the fleet?{' '}
              <Link to="/login" className="font-semibold hover:underline" style={{ color: cyan }}>
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>

      <footer className="absolute bottom-0 left-0 right-0 px-6 py-6">
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {['About Us', 'Contact Us', 'Privacy Policy', 'Terms of Service', 'Shipping', 'Returns'].map((label) => (
            <a
              key={label}
              href="#"
              className="text-[10px] font-semibold uppercase tracking-[0.15em] underline decoration-white/25 underline-offset-4 transition hover:decoration-white/50"
              style={{ color: muted }}
            >
              {label}
            </a>
          ))}
        </nav>
        <p className="mt-4 text-center text-[9px] font-medium uppercase tracking-[0.12em]" style={{ color: muted }}>
          © 2024 VisionSecur Digital Flagship. All rights reserved.
        </p>
      </footer>
    </div>
  )
}
