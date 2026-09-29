require('dotenv').config()
const express = require('express')
const app = express()
const http = require('http')
const { Server } = require('socket.io')
const mongoose = require('mongoose')
const cors = require('cors')
const port = process.env.PORT || 5000

// ROUTES
const user = require('./routes/userRoutes')
const vendor = require('./routes/vendorRoutes')
const product = require('./routes/productRoutes')
const order = require('./routes/orderRoutes')
const admin = require('./routes/adminRoutes')
const review = require('./routes/reviewRoutes')
const marketPriceRoutes = require('./routes/marketPriceRoutes')
const deliveryAgentRoutes = require('./routes/deliveryAgentRoutes')
// SERVER
const server = http.createServer(app)

// CORS CONFIG
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.FRONTEND_URL_2,
  "http://localhost:5173",
  "http://localhost:3000"
].filter(Boolean)

const corsOptions = {
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  credentials: true
}

// MIDDLEWARE — must come before everything
app.use(cors(corsOptions))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
const compression = require('compression')
app.use(compression())


// SOCKET.IO
const io = new Server(server, {
  cors: corsOptions,
  transports: ["websocket", "polling"],
  pingTimeout: 60000,      // wait 60s before closing idle connection
  pingInterval: 25000,      // ping every 25s to keep alive
  allowEIO3: true 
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
  socket.on('joinAgentRoom', (agentId) => {
      socket.join(agentId.toString())
      console.log(`Agent ${agentId} joined room`)
  })

  socket.on('disconnect', (reason) => {
    console.log(`Client disconnected: ${socket.id} — reason: ${reason}`)
  })
})

// DB
const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });

    console.log("✅ Database Connected");

    await mongoose.connection.collection('products').createIndex(
      { name: 1, price: 1 },
      { background: true }
    )
    console.log("✅ Product index ensured")

    server.listen(port, () => {
      console.log(`🚀 Server running on ${port}`);
    });

  } catch (err) {
    console.log("❌ DB Connection Failed:", err.message);
    process.exit(1); // stop app if DB fails
  }
};

startServer();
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
app.use('/api', review)
app.use('/api/market-price', marketPriceRoutes)
app.use('/api/delivery-agents', deliveryAgentRoutes)
// GLOBAL ERROR HANDLING
process.on("uncaughtException", console.error)
process.on("unhandledRejection", console.error)

