import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequestPasswordResetCode, apiResetPassword, apiVerifyPasswordResetCode } from '../api/clientApi.js'
import { useToast } from '../context/ToastContext.jsx'

const primary = '#2563eb'
const bg = '#f5f5f5'
const text = '#111827'
const muted = '#6b7280'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState('request')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (step === 'request') {
        await apiRequestPasswordResetCode(email.trim())
        setStep('verify')
        showToast('Verification code sent. Check your inbox (and spam folder).', 'success')
      } else if (step === 'verify') {
        await apiVerifyPasswordResetCode(email.trim(), code.trim())
        setStep('reset')
        showToast('Code verified. Choose a new password.', 'success')
      } else {
        await apiResetPassword(email.trim(), code.trim(), password)
        showToast('Password updated. You can sign in now.', 'success')
        setStep('request')
        setCode('')
        setPassword('')
        navigate('/login', { replace: true })
      }
    } catch (err) {
      showToast(err?.message || 'Something went wrong. Please try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const field =
    'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20'

  return (
    <div className="min-h-screen px-6 py-12 font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: bg, color: text }}>
      <div className="mx-auto max-w-md">
        <Link to="/" className="text-xl font-bold tracking-tight" style={{ color: primary }}>
          SecurLed
        </Link>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight">Reset password</h1>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: muted }}>
            Enter the email for your store account. We will send a 6-digit code. If email is not configured on the server,
            your administrator must set <code className="rounded bg-slate-100 px-1">MAIL_*</code> in <code className="rounded bg-slate-100 px-1">.env</code>.
          </p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="forgot-email" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.ma"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
                disabled={step !== 'request'}
                required
              />
            </div>

            {step !== 'request' ? (
              <div>
                <label htmlFor="forgot-code" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Verification code
                </label>
                <input
                  id="forgot-code"
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  className={field}
                  placeholder="6-digit code"
                  maxLength={6}
                />
              </div>
            ) : null}

            {step === 'reset' ? (
              <div>
                <label htmlFor="forgot-pass" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  New password
                </label>
                <input
                  id="forgot-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={field}
                  placeholder="At least 8 characters"
                  minLength={8}
                />
              </div>
            ) : null}

            <button
              type="submit"
              className="w-full rounded-lg py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ backgroundColor: primary }}
              disabled={busy}
            >
              {busy ? 'Please wait…' : step === 'request' ? 'Send code' : step === 'verify' ? 'Verify code' : 'Update password'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm" style={{ color: muted }}>
            <Link to="/login" className="font-semibold hover:underline" style={{ color: primary }}>
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
