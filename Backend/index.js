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

// SERVER
const server = http.createServer(app)

// CORS CONFIG
const corsOptions = {
  origin: [process.env.FRONTEND_URL],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  credentials: true
}

// MIDDLEWARE — must come before everything
app.use(cors(corsOptions))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// SOCKET.IO
const io = new Server(server, {
  cors: corsOptions,
  pingTimeout: 60000,      // wait 60s before closing idle connection
  pingInterval: 25000      // ping every 25s to keep alive
})

app.set('io', io)

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('joinAdminRoom', () => {
    socket.join('admin')
    console.log(`Admin joined room — socket: ${socket.id}`)
  })

  socket.on('joinVendorRoom', (vendorId) => {
    socket.join(vendorId.toString())
    console.log(`Vendor ${vendorId} joined room`)
  })

  socket.on('disconnect', (reason) => {
    console.log(`Client disconnected: ${socket.id} — reason: ${reason}`)
  })
})

// DB
mongoose.connect(process.env.url)
  .then(() => console.log("Database Connected"))
  .catch((err) => console.log("DB Error:", err.message))

// HEALTH CHECK
app.get('/', (req, res) => {
  res.send("API running...")
})

// ROUTES
app.use('/api/user', user)
app.use('/api/vendors', vendor)
app.use('/api/product', product)
app.use('/api', order)
app.use('/api/admin', admin)

// GLOBAL ERROR HANDLING
process.on("uncaughtException", console.error)
process.on("unhandledRejection", console.error)

// START
server.listen(port, () => {
  console.log(`Server running on ${port}`)
})