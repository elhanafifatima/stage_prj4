import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequestPasswordResetCode, apiResetPassword, apiVerifyPasswordResetCode } from '../api/clientApi.js'
import { useToast } from '../context/ToastContext.jsx'

const brandRed = '#E10613'
const bgPage = '#090b10'
const cardBg = '#16191f'

function IconEnvelope() {
  return (
    <svg className="h-5 w-5 shrink-0 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
    </svg>
  )
}

function IconEncrypted() {
  return (
    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/85">
      <svg className="h-3.5 w-3.5 text-white/85" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V7.875a4.125 4.125 0 0 0-8.25 0V10.5m-1.5 0h11.25A2.25 2.25 0 0 1 20.25 12.75v6A2.25 2.25 0 0 1 18 21H6a2.25 2.25 0 0 1-2.25-2.25v-6A2.25 2.25 0 0 1 6 10.5Z" />
      </svg>
      Encryption: AES-256-GCM
    </div>
  )
}

function IconNode() {
  return (
    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/40">Node: Alpha-7</div>
  )
}

function IconArrowLeft() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
    </svg>
  )
}

function IconGrid() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 6h.008v.008H7.5V6Zm0 6h.008v.008H7.5V12Zm0 6h.008v.008H7.5V18Zm4.496-12h.008v.008h-.008V6Zm0 6h.008v.008h-.008V12Zm0 6h.008v.008h-.008V18Zm4.504-12h.008v.008H16.5V6Zm0 6h.008v.008H16.5V12Zm0 6h.008v.008H16.5V18Z" />
    </svg>
  )
}

function VisionLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-6 w-6">
        <div className="absolute inset-0 rounded-[6px] bg-[#E10613]/90 rotate-12" />
        <div className="absolute inset-[5px] rounded-[3px] bg-black" />
      </div>
      <span className="text-3xl font-extrabold uppercase tracking-tight text-white">VisionSecur</span>
    </div>
  )
}

export default function ForgotPassword() {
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
        showToast('Verification code sent. Check your inbox.', 'success')
      } else if (step === 'verify') {
        await apiVerifyPasswordResetCode(email.trim(), code.trim())
        setStep('reset')
        showToast('Code verified. Set a new password.', 'success')
      } else {
        await apiResetPassword(email.trim(), code.trim(), password)
        showToast('Password updated. You can login now.', 'success')
        setStep('request')
        setCode('')
        setPassword('')
      }
    } catch (err) {
      showToast(err?.message || 'Action failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="relative min-h-screen overflow-hidden px-6 py-10 font-[Inter,system-ui,sans-serif] md:px-8"
      style={{ backgroundColor: bgPage }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#0e121b]/80 via-[#090b10] to-[#08090d]" />
      <div className="pointer-events-none absolute -bottom-10 left-0 right-0 select-none text-center text-[180px] font-black uppercase tracking-tight text-white/[0.04] md:text-[240px]">
        Recovery
      </div>

      <div className="relative z-10">
        <Link to="/" className="inline-flex items-center">
          <VisionLogo />
        </Link>

        <div
          className="mt-8 w-full max-w-[380px] rounded-2xl border border-white/[0.08] px-8 py-8 shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
          style={{ backgroundColor: cardBg }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ backgroundColor: brandRed }} />
            Terminal Authentication
          </p>
          <h1 className="mt-4 text-5xl font-extrabold leading-none tracking-tight text-white">Access Recovery</h1>
          <p className="mt-5 text-[29px] leading-relaxed text-white/75">
            Identify your authorized node via registered email. A secure cryptographic reset link will be dispatched to your terminal.
          </p>

          <form className="mt-9" onSubmit={handleSubmit}>
            <label htmlFor="forgot-email" className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
              Registered Email Interface
            </label>
            <div className="flex items-center gap-3 rounded-none border border-white/10 bg-white/15 px-4 py-3 transition focus-within:border-white/20">
              <IconEnvelope />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="@user@visionsecur.sys"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/25 focus:outline-none"
                disabled={step !== 'request'}
              />
            </div>

            {step !== 'request' ? (
              <div className="mt-4">
                <label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
                  Verification code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  className="w-full border border-white/10 bg-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35"
                  placeholder="6-digit code"
                />
              </div>
            ) : null}

            {step === 'reset' ? (
              <div className="mt-4">
                <label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
                  New password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-white/10 bg-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35"
                  placeholder="Minimum 8 characters"
                />
              </div>
            ) : null}

            <button
              type="submit"
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-lg py-4 text-[17px] font-extrabold uppercase tracking-[0.12em] text-white transition hover:brightness-110"
              style={{ backgroundColor: brandRed }}
              disabled={busy}
            >
              {busy ? 'Please Wait...' : step === 'request' ? 'Reset Access Key' : step === 'verify' ? 'Verify Access Key' : 'Update Access Key'}
              <IconGrid />
            </button>
          </form>

          <div className="mt-8 border-t border-white/10 pt-7">
            <Link to="/login" className="inline-flex items-center gap-2 text-[25px] text-white/75 transition hover:text-white">
              <IconArrowLeft />
              Return to Primary Login
            </Link>
          </div>

          <div className="mt-7 flex items-center justify-between rounded-xl border border-white/10 bg-black/45 px-3 py-2">
            <IconEncrypted />
            <IconNode />
          </div>
        </div>
      </div>
    </div>
  )
}
