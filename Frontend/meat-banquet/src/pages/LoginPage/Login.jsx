import './Login.css'
import React, { useState } from 'react'
import Axios from 'axios'
import {useNavigate,Link, useLocation} from 'react-router-dom'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [formData,setFormData] = useState({
      email:'',
      password:''
    })
  const redirectTo = location.state?.redirectTo||'/'


    const handleSubmit = async (e)=>{
      e.preventDefault()
      try {
        const response = await Axios.post(import.meta.env.VITE_Login_Url,formData)
        localStorage.setItem("token",response.data.token)
        alert("Login successfully")
        navigate(redirectTo)
      } catch (error) {
        alert(error.response?.data?.message || "Login Failed")
      }
    }
      
      
  return (
    <>
    <div className="login-page">
      <form className="login-form" onSubmit={handleSubmit}>
        <h1>Login</h1>
        <div className="form-floating mb-3">
          <input 
            type="email" 
            className="form-control" 
            id="floatingEmail" 
            placeholder="name@gmail.com"
            value={formData.email}
            onChange={(e)=>setFormData({...formData,email:e.target.value})}
            />
          <label htmlFor="floatingEmail">Email address</label>
        </div>
        <div className="form-floating">
          <input 
            type={showPassword?"text":"password"} 
            className="form-control" 
            id="floatingPassword" 
            placeholder="Password"
            value={formData.password}
            onChange={(e)=>setFormData({...formData,password:e.target.value})}
            />
          <label htmlFor="floatingPassword">Password</label>
        </div>
        <div className="form-check mt-2">
          <input
            type="checkbox"
            className="form-check-input"
            id="showPassword"
            checked={showPassword}
            onChange={() => setShowPassword(!showPassword)}
          />
          <label className="form-check-label" htmlFor="showPassword">
            Show Password
          </label>
        </div>
        <button 
          type='submit' 
          className="btn btn-primary" 
          >Login</button>
        <br/>
          <h5>New to Meat Banquet? <Link to='/signup'>Sign up</Link> </h5>
      </form>
      
      </div>
  </>
  )
}

export default Login