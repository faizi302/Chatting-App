// User.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    nickName: { type: String, required: true, unique: true, trim: true },
    profileImage: { type: String, default: "" },
    rooms: [{ type: mongoose.Schema.Types.ObjectId, ref: "Room" }],
    lastSeen: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);