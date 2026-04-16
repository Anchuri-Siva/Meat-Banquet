import { useNavigate } from "react-router-dom"
import './Errorpage.css'

function ErrorPage({ message }) {
  const navigate = useNavigate()

  return (
    <div className="error-container">
      <h2 className="error-title">{message}</h2>

      <div className="error-buttons">
        <button className="retry-btn" onClick={() => navigate(0)}>
          🔄 Retry
        </button>

        <button className="home-btn" onClick={() => navigate("/")}>
          🏠 Go Home
        </button>
      </div>
    </div>
  )
}

export default ErrorPage