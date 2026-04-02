import { useState, useRef } from "react"
import "./VendorRegistrationPage.css"
import Axios from "axios"
import { Link, useNavigate } from "react-router-dom"
import Navbar from "../../components/NavBar/Navbar"

function VendorRegistrationPage() {

  const [showPassword, setShowPassword] = useState(false)
  const [isChecked, setIsChecked] = useState(false)
  const [preview,setPreview] = useState(null)
  const fileInputRef = useRef(null)
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    name:"",
    shopName:"",
    email:"",
    phoneNumber:"",
    password:"",
    shopImage:null,
    description:"",
    shopStreet:"",
    shopArea:"",
    shopCity:"",
    shopPincode:"",

    homeStreet:"",
    homeArea:"",
    homeCity:"",
    homePincode:""
    
  })

  const handleSubmit = async (e)=>{
    e.preventDefault()

    try{

      if(formData.phoneNumber.length !== 10){
        alert("Phone number must be exactly 10 digits")
        return
      }

      const data = new FormData()

      Object.keys(formData).forEach(key=>{
        data.append(key,formData[key])
        })


      const response = await Axios.post(import.meta.env.VITE_Vendor_Register_Url,data,
          {
            headers:{
            "Content-Type":
            "multipart/form-data"
            }
          }
          )
      if(response.data.token){
        localStorage.setItem("vendorToken",response.data.token)
        localStorage.setItem("vendorStatus",response.data.vendor.status)
      }
      
      

      e.target.reset()
      if(preview){
        URL.revokeObjectURL(preview)
        }
      setFormData({
        name:"",
        shopName:"",
        email:"",
        phoneNumber:"",
        password:"",
        shopImage:null,
        description:""
      })

      
      
      setPreview(null)
      setIsChecked(false)

      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }

      alert("Registration submitted. Waiting for admin approval.")
      navigate("/vendor/login")
      

    }catch(error){

      alert(
        error.response?.data?.message || "Vendor registration failed"
      )
    }
  }

  return (
    <>
    <Navbar/>

    <div >

    <div className="vendor-page"  >

      <form
        className="vendor-form"
        onSubmit={handleSubmit}
      >

        <h1>Vendor Registration</h1>

        {/* NAME */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="Name"
            required
            value={formData.name}
            onChange={(e)=>
              setFormData({
                ...formData,
                name:e.target.value
              })
            }
          />
          <label>Full Name</label>

        </div>


        {/* SHOP NAME */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="Shop Name"
            required
            value={formData.shopName}
            onChange={(e)=>
              setFormData({
                ...formData,
                shopName:e.target.value
              })
            }
          />

          <label>Shop Name</label>

        </div>


        {/* EMAIL */}

        <div className="form-floating mb-3">

          <input
            type="email"
            className="form-control"
            placeholder="Email"
            required
            value={formData.email}
            onChange={(e)=>
              setFormData({
                ...formData,
                email:e.target.value
              })
            }
          />

          <label>Email Address</label>

        </div>


        {/* PHONE */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="Phone Number"
            required
            maxLength="10"
            value={formData.phoneNumber}
            onChange={(e)=>{

              const value = e.target.value

              if(/^\d*$/.test(value)){
                setFormData({
                    ...formData,
                    phoneNumber:value
                  })
              }
            }}
      />

          <label>Phone Number</label>

        </div>


        {/* PASSWORD */}

        <div className="form-floating">

          <input
            type={showPassword ? "text":"password"}
            className="form-control"
            placeholder="Password"
            required
            value={formData.password}
            onChange={(e)=>
              setFormData({
                ...formData,
                password:e.target.value
              })
            }
          />

          <label>Password</label>

        </div>


        {/* SHOW PASSWORD */}

        <div className="form-check mt-2">

          <input
            type="checkbox"
            className="form-check-input"
            checked={showPassword}
            onChange={()=>setShowPassword(!showPassword)}
          />

          <label className="form-check-label">
            Show Password
          </label>

        </div>

        {/* ================= SHOP ADDRESS ================= */}

          <h5 className="mt-4">Shop Address</h5>


          {/* SHOP STREET */}

          <div className="form-floating mb-3">

            <input
              type="text"
              className="form-control"
              placeholder="Street"
              required
              value={formData.shopStreet}
              onChange={(e)=>
                setFormData({
                  ...formData,
                  shopStreet: e.target.value
                })
              }
            />

            <label>Street</label>

          </div>



          {/* SHOP AREA */}

          <div className="form-floating mb-3">

            <input
              type="text"
              className="form-control"
              placeholder="Area"
              required
              value={formData.shopArea}
              onChange={(e)=>
                setFormData({
                  ...formData,
                  shopArea: e.target.value
                })
              }
            />

            <label>Area</label>

          </div>



          {/* SHOP CITY */}

          <div className="form-floating mb-3">

            <input
              type="text"
              className="form-control"
              placeholder="City"
              required
              value={formData.shopCity}
              onChange={(e)=>
                setFormData({
                  ...formData,
                  shopCity: e.target.value
                })
              }
            />

            <label>City</label>

          </div>



          {/* SHOP PINCODE */}

          <div className="form-floating mb-3">

            <input
              type="text"
              className="form-control"
              placeholder="Pincode"
              required
              maxLength="6"
              value={formData.shopPincode}
              onChange={(e)=>{

                const value = e.target.value

                if(/^\d*$/.test(value)){

                  setFormData({
                    ...formData,
                    shopPincode: value
                  })

                }

              }}
            />

            <label>Pincode</label>

          </div>


        {/* SHOP IMAGE */}

       <div className="mt-3">

          <label className="form-label">
            Upload Shop Image
          </label>

          <input
            type="file"
            ref={fileInputRef}
            className="form-control"
            accept="image/*"
            onChange={(e)=>{

              const file = e.target.files[0]

              if(file && file.size > 10 * 1024 * 1024){
                alert("Image must be under 10MB")
                if(fileInputRef.current){
                      fileInputRef.current.value = ""
                    }

                    setPreview(null)
                return
              }

            setPreview(URL.createObjectURL(file))

            setFormData({
                ...formData,
                shopImage:file
              })

            }}
          />

          {preview && (

          <img
            src={preview}
            alt="Preview"
            className="preview-img"
          />

          )}

          </div>


        {/* DESCRIPTION */}

        <div className="form-floating mt-3">

          <textarea
            className="form-control"
            placeholder="Shop Description"
            style={{height:"100px"}}
            value={formData.description}
            onChange={(e)=>
              setFormData({
                ...formData,
                description:e.target.value
              })
            }
          />

          <label>Shop Description</label>

        </div>

        {/* ================= HOME ADDRESS ================= */}

        <h5 className="mt-4">Home Address</h5>


        {/* HOME STREET */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="Street"
            required
            value={formData.homeStreet}
            onChange={(e)=>
              setFormData({
                ...formData,
                homeStreet: e.target.value
              })
            }
          />

          <label>Street</label>

        </div>



        {/* HOME AREA */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="Area"
            required
            value={formData.homeArea}
            onChange={(e)=>
              setFormData({
                ...formData,
                homeArea: e.target.value
              })
            }
          />

          <label>Area</label>

        </div>



        {/* HOME CITY */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="City"
            required
            value={formData.homeCity}
            onChange={(e)=>
              setFormData({
                ...formData,
                homeCity: e.target.value
              })
            }
          />

          <label>City</label>

        </div>



        {/* HOME PINCODE */}

        <div className="form-floating mb-3">

          <input
            type="text"
            className="form-control"
            placeholder="Pincode"
            required
            maxLength="6"
            value={formData.homePincode}
            onChange={(e)=>{

              const value = e.target.value

              if(/^\d*$/.test(value)){

                setFormData({
                  ...formData,
                  homePincode: value
                })

              }

            }}
          />

          <label>Pincode</label>

        </div>


        {/* TERMS */}

        <div className="form-check mt-3">

          <input
            type="checkbox"
            className="form-check-input"
            checked={isChecked}
            onChange={(e)=>setIsChecked(e.target.checked)}
          />

          <label className="form-check-label">

            I agree to Meat Banquet vendor <Link to="/terms/vendor">Policies</Link>

          </label>

        </div>


        {/* BUTTON */}

        <button
          type="submit"
          className="btn btn-danger mt-3"
          disabled={!isChecked ||!formData.shopImage ||formData.phoneNumber.length !== 10}
        >

          Register Shop

        </button>


        <h5 className="mt-3">

          Already registered?

          <Link to="/vendor/login">

            Vendor Login

          </Link>

        </h5>

      </form>

    </div>
    </div>
  </>
  )

}

export default VendorRegistrationPage