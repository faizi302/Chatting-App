// GroupMembersModal.jsx
import React from "react";
import { Users, X } from "lucide-react";

export default function GroupMembersModal({ members, usersMap, onClose, onUserClick }) {
  return (
    <div
      className="modal-overlay"
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.8)", backdropFilter: "blur(12px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        className="modal-box"
        style={{
          background: "#181830",
          border: "1px solid rgba(124,58,237,0.3)",
          borderRadius: 24, padding: 32,
          width: 400, maxWidth: "90vw",
          boxShadow: "0 24px 80px rgba(0,0,0,0.7)",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: "#f0f0ff" }}>
            <Users size={20} color="#a78bfa" /> Group Members
          </div>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "rgba(167,139,250,0.5)", cursor: "pointer", padding: 6, borderRadius: 8, transition: "color 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.color = "#f0f0ff"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "rgba(167,139,250,0.5)"; }}
          >
            <X size={22} />
          </button>
        </div>

        {/* Members list */}
        <div style={{ maxHeight: 380, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          {members.length === 0 ? (
            <div style={{ textAlign: "center", fontSize: 15, color: "rgba(167,139,250,0.4)", fontStyle: "italic", padding: "24px 0" }}>
              No members.
            </div>
          ) : (
            members.map(member => {
              const user = usersMap[member._id || member] || { nickName: "Unknown", profileImage: "" };
              return (
                <div
                  key={member._id || member}
                  onClick={() => onUserClick({ _id: member._id || member, ...user })}
                  style={{
                    display: "flex", alignItems: "center", gap: 14,
                    padding: "12px 14px", borderRadius: 14, cursor: "pointer",
                    transition: "background 0.15s",
                    border: "1px solid transparent",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(124,58,237,0.1)"; e.currentTarget.style.borderColor = "rgba(124,58,237,0.2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "transparent"; }}
                >
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={user.nickName}
                      style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(124,58,237,0.35)", flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{
                      width: 44, height: 44, borderRadius: "50%",
                      background: "linear-gradient(135deg,#7c3aed,#06b6d4)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 17, color: "white",
                      border: "2px solid rgba(124,58,237,0.35)", flexShrink: 0,
                    }}>
                      {user.nickName?.[0]?.toUpperCase() || "?"}
                    </div>
                  )}
                  <span style={{ fontSize: 15, color: "#f0f0ff", fontWeight: 500 }}>
                    {user.nickName || "Unknown"}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}