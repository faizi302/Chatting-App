// socketController.js
import Message from "../models/Message.js";
import Room from "../models/Room.js";
import User from "../models/User.js";

const onlineUsers = {};     // socket.id → { userId, nickName }
const typingInRoom = {};    // roomId → Set of userIds

export const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("New connection:", socket.id);

    socket.on("login", async ({ userId }) => {
      try {
        const user = await User.findById(userId);
        if (!user) return socket.disconnect();

        onlineUsers[socket.id] = {
          userId: user._id.toString(),
          nickName: user.nickName,
        };

        socket.join(user._id.toString());

        const userRooms = await Room.find({ members: user._id }).select("_id");
        userRooms.forEach((room) => {
          socket.join(room._id.toString());
        });

        io.emit("user_status", {
          userId: user._id.toString(),
          status: "online",
        });

        socket.emit("online_list", [...new Set(Object.values(onlineUsers).map(u => u.userId))]);
      } catch (err) {
        console.error("Login error:", err);
      }
    });

    socket.on("join_room", async ({ roomId }) => {
      try {
        const room = await Room.findById(roomId);
        if (!room) return;
        if (!room.members.some(m => m.toString() === onlineUsers[socket.id]?.userId)) {
          return;
        }

        socket.join(roomId);

        const messages = await Message.find({ roomId })
          .sort({ createdAt: 1 })
          .limit(200)
          .populate({
            path: 'repliedTo',
            select: 'content senderName senderId mediaType mediaUrl createdAt'
          });
        socket.emit("room_history", messages);
      } catch (err) {
        console.error("Join room error:", err);
      }
    });

    socket.on("send_message", async ({ roomId, content, senderId, mediaType, mediaUrl, repliedTo }) => {
      try {
        const sender = await User.findById(senderId);
        const room = await Room.findById(roomId);
        const newMessage = new Message({
          roomId,
          senderId,
          senderName: sender ? sender.nickName : "Unknown",
          content,
          mediaType,
          mediaUrl,
          repliedTo: repliedTo || null,
          roomMembersCount: room.members.length, // Snapshot for read receipts
        });
        await newMessage.save();

        const populatedMsg = await Message.findById(newMessage._id)
          .populate({
            path: 'repliedTo',
            select: 'content senderName senderId mediaType mediaUrl createdAt'
          });

        await Room.updateOne({ _id: roomId }, { lastActivity: new Date() });

        io.to(roomId).emit("new_message", populatedMsg);
      } catch (err) {
        console.error("Send message error:", err);
      }
    });

    socket.on("add_reaction", async ({ messageId, emoji, userId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const existing = message.reactions.find(r => r.emoji === emoji);
        if (existing) {
          if (!existing.userIds.includes(userId)) existing.userIds.push(userId);
        } else {
          message.reactions.push({ emoji, userIds: [userId] });
        }

        await message.save();

        io.to(message.roomId.toString()).emit("reaction_added", { messageId, emoji, userId });
      } catch (err) {
        console.error("Add reaction error:", err);
      }
    });

    socket.on("typing_start", ({ roomId }) => {
      const user = onlineUsers[socket.id];
      if (!user || !roomId) return;

      if (!typingInRoom[roomId]) typingInRoom[roomId] = new Set();
      typingInRoom[roomId].add(user.userId);

      io.to(roomId).emit("typing_users", {
        roomId,
        typing: Array.from(typingInRoom[roomId]),
      });
    });

    socket.on("typing_stop", ({ roomId }) => {
      const user = onlineUsers[socket.id];
      if (!user || !roomId || !typingInRoom[roomId]) return;

      typingInRoom[roomId].delete(user.userId);
      if (typingInRoom[roomId].size === 0) delete typingInRoom[roomId];

      io.to(roomId).emit("typing_users", {
        roomId,
        typing: typingInRoom[roomId] ? Array.from(typingInRoom[roomId]) : [],
      });
    });

    socket.on("user_updated", (data) => io.emit("user_updated", data));
    socket.on("room_updated", (data) => io.emit("room_updated", data));

    socket.on("disconnect", async () => {
      const user = onlineUsers[socket.id];
      if (user) {
        const now = new Date();
        try {
          await User.findByIdAndUpdate(user.userId, { lastSeen: now });
        } catch (err) {
          console.error('Update lastSeen error:', err);
        }

        io.emit("user_status", {
          userId: user.userId,
          status: "offline",
          lastSeen: now.toISOString(),
        });

        delete onlineUsers[socket.id];

        Object.keys(typingInRoom).forEach(roomId => {
          if (typingInRoom[roomId].has(user.userId)) {
            typingInRoom[roomId].delete(user.userId);
            io.to(roomId).emit("typing_users", {
              roomId,
              typing: Array.from(typingInRoom[roomId] || []),
            });
          }
        });
      }
      console.log("Disconnected:", socket.id);
    });

    socket.on("message_delivered", async ({ messageId }) => {
      const user = onlineUsers[socket.id];
      if (!user) return;
      const userId = user.userId;

      try {
        const message = await Message.findById(messageId);
        if (!message) return;
        if (message.deliveredTo.includes(userId)) return;
        if (message.senderId.toString() === userId) return;

        message.deliveredTo.push(userId);
        await message.save({ validateBeforeSave: false });

        const room = await Room.findById(message.roomId);
        io.to(message.roomId.toString()).emit("message_receipt_updated", {
          messageId: message._id.toString(),
          deliveredCount: message.deliveredTo.length,
          readCount: message.readBy.length,
          isGroup: room.type === "group",
        });
      } catch (err) {
        console.error("Delivered update error:", err);
      }
    });

    socket.on("mark_delivered", async ({ messageIds, roomId }) => {
      const user = onlineUsers[socket.id];
      if (!user) return;
      const userId = user.userId;

      try {
        const messages = await Message.find({
          _id: { $in: messageIds },
          roomId,
          senderId: { $ne: userId },
          deliveredTo: { $ne: userId }
        });

        for (const msg of messages) {
          msg.deliveredTo.push(userId);
          await msg.save({ validateBeforeSave: false });
        }

        if (messages.length > 0) {
          const room = await Room.findById(roomId);
          io.to(roomId).emit("messages_receipts_updated", {
            updatedMessages: messages.map(m => ({
              messageId: m._id.toString(),
              deliveredCount: m.deliveredTo.length,
              readCount: m.readBy.length,
            })),
            isGroup: room.type === "group",
          });
        }
      } catch (err) {
        console.error("Bulk delivered error:", err);
      }
    });

    socket.on("mark_read", async ({ messageIds, roomId }) => {
      const user = onlineUsers[socket.id];
      if (!user) return;
      const userId = user.userId;

      try {
        const room = await Room.findById(roomId);
        if (!room) return;

        const messages = await Message.find({
          _id: { $in: messageIds },
          roomId,
          senderId: { $ne: userId },
          readBy: { $ne: userId }
        });

        for (const msg of messages) {
          msg.readBy.push(userId);
          await msg.save({ validateBeforeSave: false });
        }

        if (messages.length > 0) {
          const eventPayload = {
            updatedMessages: messages.map(m => ({
              messageId: m._id.toString(),
              deliveredCount: m.deliveredTo.length,
              readCount: m.readBy.length,
            })),
            isGroup: room.type === "group",
          };

          io.to(roomId).emit("messages_receipts_updated", eventPayload);
        }
      } catch (err) {
        console.error("Bulk read error:", err);
      }
    });

    socket.on("get_message_readers", async ({ messageId }) => {
      try {
        const message = await Message.findById(messageId).populate('readBy', 'nickName profileImage');
        if (!message) return;

        socket.emit("message_readers", {
          messageId,
          readers: message.readBy.map(u => ({
            id: u._id.toString(),
            name: u.nickName,
            profileImage: u.profileImage || "",
          })),
        });
      } catch (err) {
        console.error("Get readers error:", err);
      }
    });

    socket.on("user_updated", (data) => io.emit("user_updated", data));
    socket.on("room_updated", (data) => io.emit("room_updated", data));
  });
};