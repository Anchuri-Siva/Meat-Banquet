require('dotenv').config()
const express = require('express')
const app = express()
const mangoose = require('mongoose')
const port = 5000

app.use(express.json())

mangoose.connect(process.env.url)
.then(()=>{console.log("DataBase is Connected...")})
.catch((error)=>{console.log(error)})

app.get('/',(req,res)=>{
    res.status(200).send("This is the first api server")
})


app.listen(port,()=>{
    console.log(`The server is running at ${port}`)
})








