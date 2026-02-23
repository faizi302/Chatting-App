// server.js
import express from "express";
import "./config/env.js";
import http from "http";
import cors from "cors";
// import dotenv from "dotenv";
import { Server } from "socket.io";

import connectDB from "./config/db.js";           // ← make sure this exists
import userRoutes from "./routes/userRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { socketHandler } from "./controllers/socketController.js";
import { uploadFile , upload } from "./controllers/uploadController.js";

// dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/users", userRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/messages", messageRoutes);

app.post("/api/upload" , upload.single('file'), uploadFile);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // ← update for production
    methods: ["GET", "POST"],
  },
});

socketHandler(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});