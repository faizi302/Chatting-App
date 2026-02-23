// roomController.js
import mongoose from "mongoose";
import Room from "../models/Room.js";
import User from "../models/User.js";
import Message from "../models/Message.js";

export const createOrGetRoom = async (req, res) => {
  try {
    const { name, members, type, profileImage = "" } = req.body;

    console.log("[createOrGetRoom] Request body:", { name, members, type, profileImage });

    if (!type || !["private", "group"].includes(type)) {
      return res.status(400).json({ message: "Invalid room type" });
    }

    if (!Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ message: "At least one member is required" });
    }

    const memberIds = members.map(id => {
      try {
        return new mongoose.Types.ObjectId(id);
      } catch (err) {
        console.error("[createOrGetRoom] Invalid ObjectId:", id);
        return null;
      }
    }).filter(Boolean);

    if (memberIds.length !== members.length) {
      return res.status(400).json({ message: "One or more member IDs are invalid" });
    }

    let room;

    if (type === "private") {
      if (memberIds.length !== 2) {
        return res.status(400).json({ message: "Private chat needs exactly 2 members" });
      }

      room = await Room.findOne({
        type: "private",
        members: { $all: memberIds, $size: 2 },
      }).populate("members", "nickName lastSeen profileImage");

      console.log("[createOrGetRoom] Existing private room:", room ? room._id.toString() : "not found");
    } 
    else if (type === "group") {
      if (!name?.trim()) {
        return res.status(400).json({ message: "Group name is required" });
      }

      room = await Room.findOne({ name: name.trim(), type: "group" });

      if (room) {
        console.log("[createOrGetRoom] Found existing group:", room._id.toString());
        await Room.updateOne(
          { _id: room._id },
          { $addToSet: { members: { $each: memberIds } } }
        );
        await User.updateMany(
          { _id: { $in: memberIds } },
          { $addToSet: { rooms: room._id } }
        );
        room = await Room.findById(room._id).populate("members", "nickName lastSeen profileImage");
        return res.status(200).json(room);
      }
    }

    if (!room) {
      const newRoom = new Room({
        name: type === "group" ? name.trim() : undefined,
        members: memberIds,
        type,
        profileImage: type === "group" ? profileImage : "",
      });

      await newRoom.save();
      console.log("[createOrGetRoom] Created new room:", newRoom._id.toString(), "type:", type);

      await User.updateMany(
        { _id: { $in: memberIds } },
        { $addToSet: { rooms: newRoom._id } }
      );

      room = await Room.findById(newRoom._id).populate("members", "nickName lastSeen profileImage");
      return res.status(201).json(room);
    }

    res.status(200).json(room);
  } catch (err) {
    console.error("[createOrGetRoom] Error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getUserRooms = async (req, res) => {
  try {
    const { userId } = req.params;
    console.log("[getUserRooms] Fetching rooms for user:", userId);

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      console.warn("[getUserRooms] Invalid userId format:", userId);
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const rooms = await Room.find({ members: userId })
      .populate("members", "nickName lastSeen profileImage")
      .sort({ lastActivity: -1 })
      .lean(); // lean() → plain JS objects, easier to debug

    console.log("[getUserRooms] Found", rooms.length, "rooms for user", userId);
    if (rooms.length > 0) {
      console.log("[getUserRooms] First room sample:", JSON.stringify(rooms[0], null, 2));
    } else {
      console.log("[getUserRooms] No rooms found → check if user is in any room.members array");
    }

    const roomsWithUnread = await Promise.all(
      rooms.map(async (room) => {
        const unreadCount = await Message.countDocuments({
          roomId: room._id,
          senderId: { $ne: userId },
          readBy: { $ne: userId },
        });

        return {
          ...room,
          unreadCount: unreadCount || 0,
        };
      })
    );

    res.json(roomsWithUnread);
  } catch (error) {
    console.error("[getUserRooms] Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, profileImage } = req.body;

    console.log("[updateRoom] Updating room:", id, "→", { name, profileImage });

    const room = await Room.findById(id);
    if (!room) {
      console.log("[updateRoom] Room not found:", id);
      return res.status(404).json({ message: "Room not found" });
    }

    const updateData = {};
    if (name?.trim()) updateData.name = name.trim();
    if (profileImage !== undefined) updateData.profileImage = profileImage;

    const updated = await Room.findByIdAndUpdate(id, updateData, { new: true })
      .populate("members", "nickName lastSeen profileImage");

    console.log("[updateRoom] Updated successfully:", updated._id.toString());
    res.json(updated);
  } catch (error) {
    console.error("[updateRoom] Error:", error);
    res.status(500).json({ message: error.message });
  }
};