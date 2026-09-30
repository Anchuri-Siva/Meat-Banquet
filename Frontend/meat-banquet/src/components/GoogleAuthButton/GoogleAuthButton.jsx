import React, { useState } from "react"
import Axios from "axios"
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth"
import { auth } from "../../firebase"

function GoogleAuthButton({ onSuccess, onError, label, disabled, disabledHint, authUrl }) {
  const [loading, setLoading] = useState(false)

  const handleClick = async () => {
    if (disabled) {
      onError?.(disabledHint || "Please complete the required step first")
      return
    }

    try {
      setLoading(true)
      const provider = new GoogleAuthProvider()
      const result = await signInWithPopup(auth, provider)
      const idToken = await result.user.getIdToken()

      const res = await Axios.post(
        authUrl || import.meta.env.VITE_Google_Auth_Url,
        { idToken }
      )

      onSuccess(res.data.token, res.data)
    } catch (err) {
      console.log(err)
      const msg = err.code === "auth/popup-closed-by-user"
        ? "Google sign-in was closed before finishing"
        : err.response?.data?.message || "Google sign-in failed. Please try again."
      onError?.(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        className="auth-google-btn"
        onClick={handleClick}
        disabled={loading}
      >
        <svg width="18" height="18" viewBox="0 0 48 48">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.5 5.6 29.5 3.5 24 3.5 12.7 3.5 3.5 12.7 3.5 24S12.7 44.5 24 44.5 44.5 35.3 44.5 24c0-1.2-.1-2.4-.4-3.5z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.5 6.6 29.5 4.5 24 4.5c-7.7 0-14.3 4.4-17.7 10.2z"/>
          <path fill="#4CAF50" d="M24 44.5c5.4 0 10.3-2 14-5.3l-6.5-5.3c-2 1.4-4.6 2.3-7.5 2.3-5.3 0-9.7-3.1-11.3-7.6l-6.6 5.1C9.6 40 16.3 44.5 24 44.5z"/>
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.7l6.5 5.3C40.8 36.2 44.5 30.7 44.5 24c0-1.2-.1-2.4-.4-3.5z"/>
        </svg>
        {loading ? "Signing in…" : label}
      </button>
      {disabled && disabledHint && <p className="auth-google-hint">{disabledHint}</p>}
    </div>
  )
}

export default GoogleAuthButton