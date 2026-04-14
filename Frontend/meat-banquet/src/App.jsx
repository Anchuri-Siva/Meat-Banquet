import { Outlet } from 'react-router-dom'
import ScrollToTop from './components/Scroll/ScrollToTop'
import Navbar from './components/NavBar/Navbar'

function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <Outlet />
    </>
  )
}

export default App