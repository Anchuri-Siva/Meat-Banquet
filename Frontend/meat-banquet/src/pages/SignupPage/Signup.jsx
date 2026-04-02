/* import { useEffect } from "react" */
import { useState } from "react"
import "./Signup.css"
import Axios from 'axios'
import {Link} from 'react-router-dom'

function Signup() {
  const [isChecked, setIsChecked] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData,setFormData] = useState({
    name:'',
    email:'',
    password:''
  })

  const handleSubmit = async (e)=>{
    e.preventDefault()
    try {
      const response = await Axios.post(import.meta.env.VITE_SignUp_Url,formData)
      localStorage.setItem("token",response.data.token)
      alert("Signup successfully")
    } catch (error) {
      alert(error.response?.data?.message || "Sinup Failed")
    }
  }


  return (
    <>
    <div className="sign-page">
      <form className="sign-form" onSubmit={handleSubmit}>
        <h1>Sign up</h1>
        <div className="form-floating mb-3">
          <input 
            type="text" 
            className="form-control" 
            id="floatingName" 
            placeholder="Name"
            value={formData.name}
            onChange={(e)=>setFormData({...formData,name:e.target.value})}/>
          <label htmlFor="floatingName">Full Name</label>
        </div>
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
        <div className="form-check mt-3">
          <input
            type="checkbox"
            className="form-check-input"
            id="exampleCheck1"
            checked = {isChecked}
            onChange={(e)=>{setIsChecked(e.target.checked)}}
          />
          <label className="form-check-label" htmlFor="exampleCheck1">
            I agree to Meat Banquet <Link to="/terms/user">Terms of service</Link>, <Link to="/terms/user">Privacy Policy</Link> and <Link to="/terms/user">Content Policies</Link>
          </label>
        </div>
        <button 
          type='submit' 
          className="btn btn-primary" 
          disabled={!isChecked}  
          >Create account</button>
        <br/>
          <h5>Already have an account? <Link to= '/login'>Log in</Link></h5>
      </form>
      
      </div>
    
    </>
  )
}

export default Signup