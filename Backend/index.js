require('dotenv').config()
const express = require('express')
const app = express()
const http = require('http')
const { Server } = require('socket.io')
const mongoose = require('mongoose')
const cors = require('cors')

const port = 5000

// ROUTES
const user = require('./routes/userRoutes')
const vendor = require('./routes/vendorRoutes')
const product = require('./routes/productRoutes')
const order = require('./routes/orderRoutes')
const admin = require('./routes/adminRoutes')

// CREATE SERVER
const server = http.createServer(app)

// CORS CONFIG
const corsOptions = {
  origin: ["http://localhost:5173"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  credentials: true
}

app.use(cors(corsOptions))

// SOCKET.IO
const io = new Server(server, {
  cors: corsOptions
})

app.set('io', io)

// SOCKET CONNECTION
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('joinVendorRoom', (vendorId) => {
    socket.join(vendorId.toString())
    console.log(`Vendor ${vendorId} joined room`)
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

// MIDDLEWARE
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// DB CONNECT
mongoose.connect(process.env.url)
  .then(() => console.log("Database Connected"))
  .catch((err) => console.log("DB Error:", err.message))

// ROUTES
app.get('/', (req, res) => {
  res.send("API running...")
})

app.use('/api/user', user)
app.use('/api/vendors', vendor)
app.use('/api/product', product)
app.use('/api', order)
app.use('/api/admin', admin)

// ERROR HANDLING
process.on("uncaughtException", console.error)
process.on("unhandledRejection", console.error)

// START SERVER
server.listen(port, () => {
  console.log(`Server running on ${port}`)
})