require('dotenv').config()
const express = require('express')
const app = express()
const http = require('http')
const { Server } = require('socket.io')
const mongoose = require('mongoose')
const port = 5000
const user = require('./routes/userRoutes')
const vendor = require('./routes/vendorRoutes')
const product = require('./routes/productRoutes')
const order = require('./routes/orderRoutes')
const cors = require('cors')

// CREATE HTTP SERVER — socket.io needs this instead of app.listen
const server = http.createServer(app)

// SOCKET.IO SETUP
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"]
  }
})

// MAKE io ACCESSIBLE IN ALL ROUTES
app.set('io', io)

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  // VENDOR JOINS THEIR OWN ROOM USING THEIR VENDOR ID
  socket.on('joinVendorRoom', (vendorId) => {
    socket.join(vendorId)
    console.log(`Vendor ${vendorId} joined room`)
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

app.use(express.json())
app.use(cors())
app.use(express.urlencoded({ extended: true }))

mongoose.connect(process.env.url)
  .then(() => { console.log("DataBase is Connected...") })
  .catch((error) => { console.log("DB Connection Failed:", error.message) })

app.get('/', (req, res) => {
  res.status(200).send("This is the first api server")
})

app.use('/api/user', user)
app.use('/api/vendors', vendor)
app.use('/api/product', product)
app.use('/api', order)

// USE server.listen NOT app.listen
server.listen(port, () => {
  console.log(`The server is running at ${port}`)
})