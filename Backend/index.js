require('dotenv').config()
const express = require('express')
const app = express()
const mongoose = require('mongoose')
const port = 5000
const user = require('./routes/userRoutes')
const vendor = require('./routes/vendorRoutes')
const product = require('./routes/productRoutes')
const order = require('./routes/orderRoutes')
const cors = require('cors')


app.use(express.json())
app.use(cors({origin: process.env.my_Url}))
app.use(express.urlencoded({extended:true}))


mongoose.connect(process.env.url)
.then(()=>{console.log("DataBase is Connected...")})
.catch((error)=>{console.log(error)})

app.get('/',(req,res)=>{
    res.status(200).send("This is the first api server")
})

app.use('/api/user',user)
app.use('/api/vendor',vendor)
app.use('/api/product',product)
app.use('/api',order)

app.listen(port,()=>{
    console.log(`The server is running at ${port}`)
})








