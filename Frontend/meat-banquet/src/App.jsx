import Signup from './pages/SignupPage/Signup'
import './App.css'
import Login from './pages/LoginPage/Login'
import {Routes,Route} from 'react-router-dom'
import HomePage from './pages/HomePage/HomePage'
import DedicatedPage from './pages/DedicatedPage/DedicatedPage'
import VendorDedicatedPage from './pages/VendorDedicatedPage/VendorDedicatedPage'
function App() {

  return (
    <>
        <Routes>
          <Route path="/signup" element={<Signup/>}/>
          <Route path="/login" element={<Login/>}/>
          <Route path='/' element={<HomePage/>}/>
          <Route path='/product/:id' element={<DedicatedPage/>}></Route>
          <Route path='/vendor/:id' element={<VendorDedicatedPage/>}/>
        </Routes>
    </>
  )
}

export default App
