const CLIENT_TOKEN_KEY = 'optic_client_token'
const CLIENT_REFRESH_TOKEN_KEY = 'optic_client_refresh_token'
const CLIENT_AUTH_SUBJECT_KEY = 'optic_client_auth_subject'
const ADMIN_TOKEN_KEY = 'optic_admin_token'
const ADMIN_REFRESH_TOKEN_KEY = 'optic_admin_refresh_token'
const ADMIN_AUTH_SUBJECT_KEY = 'optic_admin_auth_subject'

export function getClientToken() {
  try {
    return localStorage.getItem(CLIENT_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setClientToken(token) {
  try {
    if (token) {
      localStorage.setItem(CLIENT_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(CLIENT_TOKEN_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function clearClientToken() {
  setClientToken(null)
}

export function getClientRefreshToken() {
  try {
    return localStorage.getItem(CLIENT_REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setClientRefreshToken(token) {
  try {
    if (token) {
      localStorage.setItem(CLIENT_REFRESH_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(CLIENT_REFRESH_TOKEN_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function getClientAuthSubject() {
  try {
    return localStorage.getItem(CLIENT_AUTH_SUBJECT_KEY)
  } catch {
    return null
  }
}

export function setClientAuthSubject(id) {
  try {
    if (id) {
      localStorage.setItem(CLIENT_AUTH_SUBJECT_KEY, id)
    } else {
      localStorage.removeItem(CLIENT_AUTH_SUBJECT_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function clearClientAuthTokens() {
  clearClientToken()
  setClientRefreshToken(null)
  setClientAuthSubject(null)
}

export function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAdminToken(token) {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function clearAdminToken() {
  setAdminToken(null)
}

export function getAdminRefreshToken() {
  try {
    return localStorage.getItem(ADMIN_REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAdminRefreshToken(token) {
  try {
    if (token) {
      localStorage.setItem(ADMIN_REFRESH_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(ADMIN_REFRESH_TOKEN_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function getAdminAuthSubject() {
  try {
    return localStorage.getItem(ADMIN_AUTH_SUBJECT_KEY)
  } catch {
    return null
  }
}

export function setAdminAuthSubject(id) {
  try {
    if (id) {
      localStorage.setItem(ADMIN_AUTH_SUBJECT_KEY, id)
    } else {
      localStorage.removeItem(ADMIN_AUTH_SUBJECT_KEY)
    }
  } catch {
    /* private mode */
  }
}

export function clearAdminAuthTokens() {
  clearAdminToken()
  setAdminRefreshToken(null)
  setAdminAuthSubject(null)
}
