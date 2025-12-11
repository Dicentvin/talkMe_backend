import mongoose from "mongoose";

mongoose.connection.on("connected", ()=>console.log("Database is connected"))

const ConnectedDB= mongoose.connect(`process.env.${MONGO_URI}`)



export default ConnectedDB