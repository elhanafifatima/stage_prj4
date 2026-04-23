/** @returns {number} letter count (Unicode) */
export function countLetters(s) {
  const m = String(s || '').match(/\p{L}/gu)
  return m ? m.length : 0
}

/**
 * Names and messages: need letters, cannot be digits-only.
 * @returns {string|null} error message or null if ok
 */
export function humanTextError(value, minLetters = 2) {
  const t = String(value || '').trim()
  if (t === '') {
    return null
  }
  if (countLetters(t) < minLetters) {
    return 'Use real words with letters — not only numbers or symbols.'
  }
  if (/^[\d\s\-.,/'’]+$/u.test(t)) {
    return 'This cannot be numbers only.'
  }
  return null
}

/** Positive amount for payments / prices (strict). */
export function positiveAmountError(raw) {
  if (raw === '' || raw === null || raw === undefined) {
    return 'Enter a valid amount.'
  }
  const n = typeof raw === 'number' ? raw : Number.parseFloat(String(raw).replace(',', '.'))
  if (!Number.isFinite(n)) {
    return 'Amount must be a number.'
  }
  if (n <= 0) {
    return 'Amount must be greater than zero.'
  }
  return null
}

/** Non-negative integer (stock, quantity). */
export function nonNegativeIntError(raw, label = 'Value') {
  const s = String(raw ?? '').trim()
  if (s === '') {
    return `${label} is required.`
  }
  if (!/^\d+$/.test(s)) {
    return `${label} must be a whole number (digits only).`
  }
  const n = Number.parseInt(s, 10)
  if (n < 0) {
    return `${label} cannot be negative.`
  }
  return null
}

/** Strip non-digits from card / CVC input. */
export function digitsOnly(s, maxLen) {
  const d = String(s || '').replace(/\D/g, '')
  return maxLen != null ? d.slice(0, maxLen) : d
}

/** Card number: 13–19 digits (demo validation). */
export function cardNumberError(digits) {
  const d = digitsOnly(digits)
  if (d.length < 13 || d.length > 19) {
    return 'Enter a valid card number (digits only).'
  }
  return null
}

/** MM / YY or MM/YY */
export function expiryError(raw) {
  const t = String(raw || '').trim()
  const m = t.match(/^(\d{1,2})\s*\/?\s*(\d{2,4})$/)
  if (!m) {
    return 'Use expiry like 08 / 28.'
  }
  const month = Number.parseInt(m[1], 10)
  if (month < 1 || month > 12) {
    return 'Month must be between 01 and 12.'
  }
  return null
}

export function cvcError(raw) {
  const d = digitsOnly(raw)
  if (d.length < 3 || d.length > 4) {
    return 'CVC must be 3 or 4 digits.'
  }
  return null
}

/** Block typing letters into numeric-only fields (controlled onChange helper). */
export function filterNumericDecimal(raw, allowComma = false) {
  let s = String(raw || '')
  if (!allowComma) {
    s = s.replace(/[^\d.]/g, '')
  } else {
    s = s.replace(/[^\d.,]/g, '')
  }
  const parts = s.split('.')
  if (parts.length > 2) {
    s = parts[0] + '.' + parts.slice(1).join('')
  }
  return s
}

export function filterIntegerString(raw) {
  return String(raw || '').replace(/\D/g, '')
}
