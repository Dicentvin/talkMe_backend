import { inngest, functions } from "./inngest/index"

import express from'express'
import dotenv from 'dotenv/config'
import e from "cors"


const app= express()
app.use("/api/inngest", serve({ client: inngest, functions }));
app.use(express.json())
app.use(cors())


app.get('/', (req, res)=>console.log("server is running"))

PORT= PORT.process.env||3000

app.listen(PORT, ()=>console.log(`server is connected ${PORT}`))


