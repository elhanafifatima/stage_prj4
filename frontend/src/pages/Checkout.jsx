import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import ProductImage from '../components/ProductImage.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useClientAccount } from '../context/ClientAccountContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import {
  cardNumberError,
  cvcError,
  digitsOnly,
  expiryError,
  humanTextError,
} from '../lib/formValidation.js'
import { PL } from '../theme/precisionLens.js'

const bg = '#0B0B0B'
const card = '#1A1A1A'
const accent = PL.red
const muted = '#888888'

const COUNTRIES = ['United States', 'France', 'Germany', 'United Kingdom', 'Canada', 'Japan', 'Other']

function formatMoney(n) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n)
}

function IconLock() {
  return (
    <svg className="h-4 w-4 shrink-0" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V7a4.5 4.5 0 1 0-9 0v3.5M6 12h12v9H6v-9Z" />
    </svg>
  )
}

function IconTruck() {
  return (
    <svg className="h-5 w-5 shrink-0" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 18.75a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm9.75 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm.75-9V9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 4.5 9v10.5"
      />
    </svg>
  )
}

function IconCard() {
  return (
    <svg className="h-5 w-5 shrink-0" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
    </svg>
  )
}

function IconShield() {
  return (
    <svg className="h-6 w-6 shrink-0 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.25">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
    </svg>
  )
}

function IconBadge() {
  return (
    <svg className="h-6 w-6 shrink-0 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.25">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" />
    </svg>
  )
}

function IconHeadset() {
  return (
    <svg className="h-8 w-8 shrink-0" style={{ color: accent }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25h4.125m-4.125 3.75H12m-8.25 2.25h4.125m-4.125 3.75H9M3.375 5.25h17.25c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125H3.375A1.125 1.125 0 0 1 2.25 16.125v-9.75c0-.621.504-1.125 1.125-1.125Z"
      />
    </svg>
  )
}

function IconCardBrand() {
  return (
    <svg className="h-5 w-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.62-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.87 4.67 2.913 4.71-.034.11-.487 1.67-1.43 3.38z" />
    </svg>
  )
}

function GoogleGMark() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-bold text-[#4285F4]" aria-hidden>
      G
    </span>
  )
}

const inputCls =
  'mt-1.5 w-full rounded-md border border-white/[0.08] px-3 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-white/20 focus:outline-none focus:ring-1 focus:ring-red-600/30'
const labelCls = 'block text-[10px] font-bold uppercase tracking-[0.14em]'

export default function Checkout() {
  const { lines, clearCart } = useCart()
  const { addOrderFromCheckout, isLoggedIn } = useClientAccount()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [zip, setZip] = useState('')
  const [country, setCountry] = useState('France')
  const [delivery, setDelivery] = useState('standard')
  const [cardName, setCardName] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0), [lines])
  const shipping = delivery === 'express' ? 24.99 : 0
  const taxable = subtotal + shipping
  const estimatedTax = taxable * 0.08
  const orderTotal = taxable + estimatedTax

  if (lines.length === 0) {
    return <Navigate to="/cart" replace />
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />
  }

  const handleWallet = (name) => {
    showToast(`${name} is not connected in this demo.`, 'info')
  }

  const handleComplete = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    const fnErr = humanTextError(fullName, 2)
    if (fnErr || !fullName.trim()) nextErrors.fullName = fnErr || 'Full name is required.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    const stErr = humanTextError(street, 2)
    if (stErr || !street.trim()) nextErrors.street = stErr || 'Street address is required.'
    const cityErr = humanTextError(city, 2)
    if (cityErr || !city.trim()) nextErrors.city = cityErr || 'City is required.'
    if (!zip.trim()) nextErrors.zip = 'Postal code is required.'
    const cnErr = humanTextError(cardName, 2)
    if (cnErr || !cardName.trim()) nextErrors.cardName = cnErr || 'Cardholder name is required.'
    const cardDigits = digitsOnly(cardNumber)
    const numErr = cardNumberError(cardDigits)
    if (numErr) nextErrors.cardNumber = numErr
    const exErr = expiryError(expiry)
    if (exErr) nextErrors.expiry = exErr
    const cvErr = cvcError(cvc)
    if (cvErr) nextErrors.cvc = cvErr
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }
    try {
      await addOrderFromCheckout({
        total: orderTotal,
        subtotal,
        shipping,
        tax: estimatedTax,
        lines: lines.map((l) => ({
          id: l.id,
          name: l.name,
          sku: l.sku,
          image_url: l.image_url,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
        })),
        shipTo: {
          fullName: fullName.trim(),
          email: email.trim(),
          company: company.trim(),
          street: street.trim(),
          city: city.trim(),
          zip: zip.trim(),
          country,
        },
      })
      clearCart()
      showToast('Order placed — thank you.', 'success')
      navigate('/catalog')
    } catch (err) {
      const msg = err?.message || 'Could not place order.'
      showToast(msg, 'error')
      setFieldErrors((prev) => ({ ...prev, form: msg }))
    }
  }

  return (
    <div className="min-h-full font-[Inter,system-ui,sans-serif]" style={{ backgroundColor: bg, color: '#fff' }}>
      <div className="border-b border-white/[0.06] px-6 py-5 md:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link to="/" className="text-sm font-bold uppercase tracking-[0.2em] text-white md:text-base">
            VisionSecur
          </Link>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
            <IconLock />
            Secure checkout
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-lg items-end justify-center gap-0 px-4">
          <div className="flex flex-col items-center">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
              style={{ backgroundColor: accent, color: '#000' }}
            >
              1
            </div>
            <span className="mt-2 text-[9px] font-bold uppercase tracking-wider" style={{ color: accent }}>
              Shipping
            </span>
          </div>
          <div className="mx-2 mb-5 h-px min-w-[3rem] flex-1 bg-white/15 sm:min-w-[4rem]" aria-hidden />
          <div className="flex flex-col items-center">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-xs font-bold"
              style={{ color: muted }}
            >
              2
            </div>
            <span className="mt-2 text-[9px] font-bold uppercase tracking-wider" style={{ color: muted }}>
              Payment
            </span>
          </div>
          <div className="mx-2 mb-5 h-px min-w-[3rem] flex-1 bg-white/15 sm:min-w-[4rem]" aria-hidden />
          <div className="flex flex-col items-center">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-xs font-bold"
              style={{ color: muted }}
            >
              3
            </div>
            <span className="mt-2 text-[9px] font-bold uppercase tracking-wider" style={{ color: muted }}>
              Review
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={handleComplete} className="mx-auto max-w-6xl px-6 py-10 md:px-10 md:py-12">
        {fieldErrors.form ? (
          <p className="mb-6 rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-300">{fieldErrors.form}</p>
        ) : null}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-10 lg:col-span-7 xl:col-span-8">
            <section>
              <div className="mb-6 flex items-center gap-2">
                <IconTruck />
                <h2 className="text-lg font-semibold text-white">Shipping details</h2>
              </div>
              <div className="space-y-4 rounded-lg border border-white/[0.06] p-5 md:p-6" style={{ backgroundColor: card }}>
                <div>
                  <label className={labelCls} style={{ color: muted }}>
                    Full name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value)
                      if (fieldErrors.fullName) setFieldErrors((x) => ({ ...x, fullName: undefined }))
                    }}
                    className={inputCls}
                    style={{ backgroundColor: '#141414' }}
                    placeholder="Alex Rivera"
                    autoComplete="name"
                  />
                  {fieldErrors.fullName ? <p className="mt-1 text-xs text-red-400">{fieldErrors.fullName}</p> : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      Professional email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (fieldErrors.email) setFieldErrors((x) => ({ ...x, email: undefined }))
                      }}
                      className={inputCls}
                      style={{ backgroundColor: '#141414' }}
                      placeholder="alex@studio.com"
                      autoComplete="email"
                    />
                    {fieldErrors.email ? <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p> : null}
                  </div>
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      Company (optional)
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className={inputCls}
                      style={{ backgroundColor: '#141414' }}
                      placeholder="Studio name"
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls} style={{ color: muted }}>
                    Street address
                  </label>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => {
                      setStreet(e.target.value)
                      if (fieldErrors.street) setFieldErrors((x) => ({ ...x, street: undefined }))
                    }}
                    className={inputCls}
                    style={{ backgroundColor: '#141414' }}
                    placeholder="123 Cinema Row"
                    autoComplete="street-address"
                  />
                  {fieldErrors.street ? <p className="mt-1 text-xs text-red-400">{fieldErrors.street}</p> : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value)
                        if (fieldErrors.city) setFieldErrors((x) => ({ ...x, city: undefined }))
                      }}
                      className={inputCls}
                      style={{ backgroundColor: '#141414' }}
                      placeholder="Paris"
                      autoComplete="address-level2"
                    />
                    {fieldErrors.city ? <p className="mt-1 text-xs text-red-400">{fieldErrors.city}</p> : null}
                  </div>
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      Zip code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={zip}
                      onChange={(e) => {
                        setZip(e.target.value)
                        if (fieldErrors.zip) setFieldErrors((x) => ({ ...x, zip: undefined }))
                      }}
                      className={inputCls}
                      style={{ backgroundColor: '#141414' }}
                      placeholder="75001"
                      autoComplete="postal-code"
                    />
                    {fieldErrors.zip ? <p className="mt-1 text-xs text-red-400">{fieldErrors.zip}</p> : null}
                  </div>
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      Country
                    </label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className={`${inputCls} cursor-pointer`}
                      style={{ backgroundColor: '#141414' }}
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c} className="bg-[#1a1a1a]">
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h3 className="mb-4 text-sm font-semibold text-white">Delivery method</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setDelivery('standard')}
                  className="rounded-lg border-2 p-4 text-left transition"
                  style={{
                    borderColor: delivery === 'standard' ? accent : 'rgba(255,255,255,0.1)',
                    backgroundColor: card,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-white">Standard shipping</p>
                      <p className="mt-1 text-lg font-bold" style={{ color: accent }}>
                        Free
                      </p>
                      <p className="mt-2 text-xs" style={{ color: muted }}>
                        5–7 business days
                      </p>
                    </div>
                    <span
                      className="mt-1 h-4 w-4 shrink-0 rounded-full border-2"
                      style={{
                        borderColor: delivery === 'standard' ? accent : muted,
                        backgroundColor: delivery === 'standard' ? accent : 'transparent',
                        boxShadow: delivery === 'standard' ? 'inset 0 0 0 3px #000' : 'none',
                      }}
                    />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDelivery('express')}
                  className="rounded-lg border-2 p-4 text-left transition"
                  style={{
                    borderColor: delivery === 'express' ? accent : 'rgba(255,255,255,0.1)',
                    backgroundColor: card,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-white">Express delivery</p>
                      <p className="mt-1 text-lg font-bold text-white">{formatMoney(24.99)}</p>
                      <p className="mt-2 text-xs" style={{ color: muted }}>
                        2–3 business days
                      </p>
                    </div>
                    <span
                      className="mt-1 h-4 w-4 shrink-0 rounded-full border-2"
                      style={{
                        borderColor: delivery === 'express' ? accent : muted,
                        backgroundColor: delivery === 'express' ? accent : 'transparent',
                        boxShadow: delivery === 'express' ? 'inset 0 0 0 3px #000' : 'none',
                      }}
                    />
                  </div>
                </button>
              </div>
            </section>

            <section>
              <div className="mb-6 flex items-center gap-2">
                <IconCard />
                <h2 className="text-lg font-semibold text-white">Payment method</h2>
              </div>
              <div className="space-y-6 rounded-lg border border-white/[0.06] p-5 md:p-6" style={{ backgroundColor: card }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleWallet('Apple Pay')}
                    className="flex items-center justify-center gap-2 rounded-md border border-white/10 bg-black py-3.5 transition hover:bg-white/5"
                  >
                    <AppleMark />
                    <span className="text-sm font-semibold text-white">Pay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleWallet('Google Pay')}
                    className="flex items-center justify-center gap-2 rounded-md border border-white/10 bg-white py-3.5 transition hover:bg-white/90"
                  >
                    <GoogleGMark />
                    <span className="text-sm font-semibold text-gray-800">Pay</span>
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: muted }}>
                    Or secure card entry
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
                <div>
                  <label className={labelCls} style={{ color: muted }}>
                    Cardholder name
                  </label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => {
                      setCardName(e.target.value)
                      if (fieldErrors.cardName) setFieldErrors((x) => ({ ...x, cardName: undefined }))
                    }}
                    className={inputCls}
                    style={{ backgroundColor: '#141414' }}
                    placeholder="Name on card"
                    autoComplete="cc-name"
                  />
                  {fieldErrors.cardName ? <p className="mt-1 text-xs text-red-400">{fieldErrors.cardName}</p> : null}
                </div>
                <div className="relative">
                  <label className={labelCls} style={{ color: muted }}>
                    Card number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) => {
                      const v = e.target.value.replace(/[^\d\s]/g, '')
                      setCardNumber(v)
                      if (fieldErrors.cardNumber) setFieldErrors((x) => ({ ...x, cardNumber: undefined }))
                    }}
                    className={`${inputCls} pr-11`}
                    style={{ backgroundColor: '#141414' }}
                    placeholder="4242 4242 4242 4242"
                    autoComplete="cc-number"
                  />
                  {fieldErrors.cardNumber ? <p className="mt-1 text-xs text-red-400">{fieldErrors.cardNumber}</p> : null}
                  <span className="pointer-events-none absolute bottom-2.5 right-3">
                    <IconCardBrand />
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      Expiry date
                    </label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => {
                        setExpiry(e.target.value)
                        if (fieldErrors.expiry) setFieldErrors((x) => ({ ...x, expiry: undefined }))
                      }}
                      className={inputCls}
                      style={{ backgroundColor: '#141414' }}
                      placeholder="MM / YY"
                      autoComplete="cc-exp"
                    />
                    {fieldErrors.expiry ? <p className="mt-1 text-xs text-red-400">{fieldErrors.expiry}</p> : null}
                  </div>
                  <div>
                    <label className={labelCls} style={{ color: muted }}>
                      CVC
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cvc}
                      onChange={(e) => {
                        setCvc(digitsOnly(e.target.value, 4))
                        if (fieldErrors.cvc) setFieldErrors((x) => ({ ...x, cvc: undefined }))
                      }}
                      className={inputCls}
                      style={{ backgroundColor: '#141414' }}
                      placeholder="123"
                      autoComplete="cc-csc"
                    />
                    {fieldErrors.cvc ? <p className="mt-1 text-xs text-red-400">{fieldErrors.cvc}</p> : null}
                  </div>
                </div>
              </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex gap-3 rounded-lg border border-white/[0.06] p-4" style={{ backgroundColor: card }}>
                <IconShield />
                <div>
                  <p className="text-xs font-semibold text-white">Secure encrypted transaction</p>
                  <p className="mt-1 text-[11px] leading-relaxed" style={{ color: muted }}>
                    256-bit AES encryption on every payment.
                  </p>
                </div>
              </div>
              <div className="flex gap-3 rounded-lg border border-white/[0.06] p-4" style={{ backgroundColor: card }}>
                <IconBadge />
                <div>
                  <p className="text-xs font-semibold text-white">Professional warranty</p>
                  <p className="mt-1 text-[11px] leading-relaxed" style={{ color: muted }}>
                    3-year comprehensive hardware care on eligible optics.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <div className="sticky top-28 space-y-5">
              <div className="rounded-lg border border-white/[0.06] p-5 md:p-6" style={{ backgroundColor: card }}>
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">Order summary</h3>
                <ul className="mt-6 space-y-5">
                  {lines.map((line) => (
                    <li key={line.id} className="flex gap-4">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md">
                        <ProductImage
                          src={line.image_url || line.image}
                          alt={line.name}
                          aspectClass="h-full w-full min-h-16"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">{line.name}</p>
                        <p className="mt-0.5 text-xs" style={{ color: muted }}>
                          SKU {line.sku} · Qty {line.quantity}
                        </p>
                        <p className="mt-2 text-sm font-bold tabular-nums text-white">
                          {formatMoney(line.unitPrice * line.quantity)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm">
                  <div className="flex justify-between gap-4">
                    <span style={{ color: muted }}>Subtotal</span>
                    <span className="tabular-nums font-medium text-white">{formatMoney(subtotal)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span style={{ color: muted }}>Shipping ({delivery === 'standard' ? 'Standard' : 'Express'})</span>
                    <span className="font-medium tabular-nums" style={{ color: shipping === 0 ? accent : '#fff' }}>
                      {shipping === 0 ? 'Free' : formatMoney(shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span style={{ color: muted }}>Estimated tax</span>
                    <span className="tabular-nums font-medium text-white">{formatMoney(estimatedTax)}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-white/10 pt-4 text-base">
                    <span className="font-bold text-white">Total</span>
                    <span className="text-xl font-bold tabular-nums" style={{ color: accent }}>
                      {formatMoney(orderTotal)}
                    </span>
                  </div>
                </div>
                <button
                  type="submit"
                  className="mt-6 w-full rounded-md py-4 text-sm font-bold uppercase tracking-[0.12em] text-black transition hover:brightness-105"
                  style={{ backgroundColor: accent }}
                >
                  Complete order
                </button>
                <p className="mt-3 text-center text-[10px] leading-relaxed" style={{ color: muted }}>
                  By completing this order you agree to our{' '}
                  <Link to="/support" className="underline decoration-white/30 underline-offset-2 hover:text-white">
                    Terms of Service
                  </Link>
                  .
                </p>
              </div>

              <div className="flex gap-4 rounded-lg border border-white/[0.06] p-5" style={{ backgroundColor: card }}>
                <IconHeadset />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em]" style={{ color: accent }}>
                    Priority support
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/85">
                    Concierge available 24/7 for optics setup and calibration.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      <footer className="border-t border-white/[0.06] px-6 py-8 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
          <Link to="/" className="text-xs font-bold uppercase tracking-[0.2em] text-white">
            VisionSecur
          </Link>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link to="/about" className="text-[10px] font-semibold uppercase tracking-wider hover:text-white" style={{ color: muted }}>
              Privacy policy
            </Link>
            <Link to="/support" className="text-[10px] font-semibold uppercase tracking-wider hover:text-white" style={{ color: muted }}>
              Terms of service
            </Link>
            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: muted }}>
              Shipping info
            </span>
          </nav>
          <p className="max-w-xs text-[9px] uppercase tracking-[0.12em]" style={{ color: muted }}>
            © 2024 VisionSecur. Engineered for clarity.
          </p>
        </div>
      </footer>
    </div>
  )
}
