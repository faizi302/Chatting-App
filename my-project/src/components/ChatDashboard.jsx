// ChatDashboard.jsx
import React, { useState, useRef, useEffect } from "react";
import Message from "./Message";
import { Send, Hash, MessageSquare, Paperclip, Zap } from "lucide-react";
import { uploadFile } from "../api/api";

const compressImage = (file, maxWidth = 800, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const ratio = img.width / img.height;
      canvas.width = maxWidth;
      canvas.height = maxWidth / ratio;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        resolve(new File([blob], file.name, { type: file.type }));
      }, file.type, quality);
    };
    img.onerror = reject;
  });
};

export default function ChatDashboard({
  activeRoom,
  messages,
  currentUser,
  socket,
  typingUsers,
  usersMap,
  onlineMap,
  onRequestReaders,
  onAddReaction,
}) {
  const [text, setText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef();
  const typingTimeout = useRef();
  const fileInputRef = useRef();

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (text && !isTyping) {
      socket.emit("typing_start", { roomId: activeRoom._id });
      setIsTyping(true);
    }
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      if (isTyping) {
        socket.emit("typing_stop", { roomId: activeRoom._id });
        setIsTyping(false);
      }
    }, 2000);
    return () => clearTimeout(typingTimeout.current);
  }, [text, isTyping, activeRoom?._id, socket]);

  const handleFileChange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    let compressed = file;
    if (file.type.startsWith("image/")) {
      try { compressed = await compressImage(file); } catch (err) { console.error("Compression failed:", err); }
    }
    try {
      const result = await uploadFile(compressed);
      if (!result?.url) throw new Error("Upload failed");
      let mediaType = "file";
      if (file.type.startsWith("image/")) mediaType = "image";
      if (file.type.startsWith("video/")) mediaType = "video";
      sendMessage(mediaType, result.url, file.name || "");
    } catch (err) {
      console.error("File upload error:", err);
      alert("Failed to upload file. Please try again.");
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const sendMessage = (mediaType = "text", mediaUrl = "", caption = "") => {
    if (mediaType === "text" && !text.trim()) return;
    try {
      socket.emit("send_message", {
        roomId: activeRoom._id,
        content: mediaType === "text" ? text : caption,
        senderId: currentUser._id,
        mediaType, mediaUrl,
        repliedTo: replyingTo?._id,
      });
      setText("");
      setReplyingTo(null);
    } catch (err) {
      console.error("Send message error:", err);
      alert("Failed to send message.");
    }
  };

  const typingText = typingUsers
    .filter(id => id !== currentUser._id)
    .map(id => usersMap[id]?.nickName)
    .filter(Boolean)
    .join(", ");

  /* ── No room selected ── */
  if (!activeRoom) {
    return (
      <div style={{
        flex: 1, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 20,
        background: "#09091a",
      }}>
        <div style={{
          width: 90, height: 90, borderRadius: 24,
          background: "rgba(24,24,48,1)",
          border: "1px solid rgba(124,58,237,0.3)",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 0 40px rgba(124,58,237,0.2)",
        }}>
          <Zap size={40} color="#7c3aed" />
        </div>
        <div style={{
          fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 24,
          background: "linear-gradient(90deg,#a78bfa,#67e8f9)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>
          Start Chatting
        </div>
        <div style={{ fontSize: 15, color: "rgba(167,139,250,0.4)" }}>
          Select a conversation or create a new group
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden", background: "#09091a" }}>

      {/* ── Chat topbar ── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12,
        padding: "14px 24px", flexShrink: 0,
        background: "rgba(13,13,31,0.9)",
        borderBottom: "1px solid rgba(124,58,237,0.12)",
      }}>
        {activeRoom.type === "group"
          ? <Hash size={18} color="#a78bfa" />
          : <MessageSquare size={18} color="#67e8f9" />
        }
        <span style={{ fontSize: 17, fontWeight: 600, color: "#f0f0ff" }}>
          {activeRoom.name ||
            activeRoom.members?.find(m => m._id !== currentUser._id)?.nickName ||
            "Chat"}
        </span>
        {activeRoom.type === "group" && (
          <span style={{ fontSize: 13, color: "rgba(167,139,250,0.45)", marginLeft: 4 }}>
            {activeRoom.memberCount || 0} members
          </span>
        )}
      </div>

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 16px" }}>
        {messages.map((m, i) => (
          <Message
            key={i}
            message={m}
            currentUser={currentUser}
            usersMap={usersMap}
            isGroup={activeRoom.type === "group"}
            onRequestReaders={onRequestReaders}
            onReply={msg => setReplyingTo(msg)}
            onAddReaction={onAddReaction}
          />
        ))}
        <div ref={scrollRef} />
      </div>

      {/* ── Input area ── */}
      <div style={{
        flexShrink: 0,
        padding: "14px 20px 18px",
        background: "rgba(9,9,26,0.97)",
        borderTop: "1px solid rgba(124,58,237,0.12)",
      }}>
        {/* Typing indicator */}
        {typingText && (
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            fontSize: 13, color: "#a78bfa", marginBottom: 10,
          }}
            className="typing-pulse"
          >
            <span className="spinner" style={{ width: 14, height: 14 }} />
            {typingText} is typing…
          </div>
        )}

        {/* Reply bar */}
        {replyingTo && (
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: "rgba(24,24,48,1)",
            border: "1px solid rgba(124,58,237,0.3)",
            borderRadius: 12, padding: "10px 16px", marginBottom: 10,
          }}>
            <span style={{ fontSize: 13, color: "rgba(167,139,250,0.6)" }}>
              Replying to:{" "}
              <span style={{ color: "#f0f0ff" }}>
                {replyingTo.content?.substring(0, 55)}…
              </span>
            </span>
            <button
              onClick={() => setReplyingTo(null)}
              style={{ background: "none", border: "none", color: "#fb7185", fontSize: 18, cursor: "pointer", lineHeight: 1, paddingLeft: 10 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Input row */}
        <div style={{
          display: "flex", alignItems: "center", gap: 12,
          background: "rgba(24,24,48,1)",
          border: "1px solid rgba(124,58,237,0.2)",
          borderRadius: 18, padding: "10px 16px",
          transition: "border-color 0.2s, box-shadow 0.2s",
        }}
          onFocusCapture={e => { e.currentTarget.style.borderColor = "rgba(124,58,237,0.55)"; e.currentTarget.style.boxShadow = "0 0 0 4px rgba(124,58,237,0.1)"; }}
          onBlurCapture={e => { e.currentTarget.style.borderColor = "rgba(124,58,237,0.2)"; e.currentTarget.style.boxShadow = "none"; }}
        >
          {/* Attach button */}
          <button
            onClick={() => fileInputRef.current.click()}
            disabled={uploading}
            title="Attach file"
            style={{
              background: "none", border: "none", cursor: "pointer",
              color: "rgba(167,139,250,0.45)", flexShrink: 0, padding: 4,
              display: "flex", alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.color = "#a78bfa"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "rgba(167,139,250,0.45)"; }}
          >
            {uploading ? <span className="spinner" /> : <Paperclip size={20} />}
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*,video/*,*/*" className="file-input" />

          {/* Text input */}
          <input
            type="text"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder="Type a message…"
            style={{
              flex: 1, background: "transparent", border: "none", outline: "none",
              fontSize: 15, color: "#f0f0ff",
            }}
          />

          {/* Send button */}
          <button
            onClick={() => sendMessage()}
            disabled={!text.trim()}
            title="Send"
            style={{
              width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
              background: text.trim()
                ? "linear-gradient(135deg,#7c3aed,#4f46e5)"
                : "rgba(124,58,237,0.15)",
              border: "none", cursor: text.trim() ? "pointer" : "default",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "white", transition: "all 0.2s",
              boxShadow: text.trim() ? "0 2px 14px rgba(124,58,237,0.5)" : "none",
            }}
            onMouseEnter={e => { if (text.trim()) { e.currentTarget.style.transform = "scale(1.1)"; e.currentTarget.style.boxShadow = "0 4px 22px rgba(124,58,237,0.65)"; } }}
            onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = text.trim() ? "0 2px 14px rgba(124,58,237,0.5)" : "none"; }}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}