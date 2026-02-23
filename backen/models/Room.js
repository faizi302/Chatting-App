// Room.js
import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  name: { type: String, trim: true, unique: true, sparse: true }, // unique for groups, sparse allows multiple nulls for private
  profileImage: { type: String, default: "" },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  type: { type: String, enum: ["private", "group"], default: "group" },
  createdAt: { type: Date, default: Date.now },
  lastActivity: { type: Date, default: Date.now },          // ← added this field
});

export default mongoose.model("Room", roomSchema);