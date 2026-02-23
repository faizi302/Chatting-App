// Header.jsx
import React, { useState } from "react";
import { Menu, X, Plus, LogOut, Edit, Users, DoorOpen, Zap, ChevronDown } from "lucide-react";

export default function Header({
  currentUser,
  activeRoom,
  onJoinClick,
  onLeaveClick,
  onEditClick,
  onLogout,
  onShowMembers,
  onToggleSidebar,
  sidebarOpen,
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <header
      className="flex items-center justify-between flex-shrink-0 relative z-40"
      style={{
        height: 68,
        padding: "0 24px",
        background: "linear-gradient(110deg, #0f0c29 0%, #1a1040 50%, #24243e 100%)",
        borderBottom: "1px solid rgba(124,58,237,0.2)",
        boxShadow: "0 4px 30px rgba(0,0,0,0.5)",
      }}
    >
      {/* Bottom glow line */}
      <div
        style={{
          position: "absolute", bottom: 0, left: 0, right: 0, height: 2,
          background: "linear-gradient(90deg, #7c3aed, #06b6d4, #ec4899, #7c3aed)",
          opacity: 0.6,
        }}
      />

      {/* LEFT — toggle + brand */}
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          style={{
            width: 42, height: 42,
            borderRadius: 12,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(124,58,237,0.25)",
            color: "#a78bfa",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", transition: "all 0.2s", flexShrink: 0,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(124,58,237,0.2)"; e.currentTarget.style.borderColor = "rgba(124,58,237,0.5)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.borderColor = "rgba(124,58,237,0.25)"; }}
          title="Toggle sidebar"
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className="flex items-center gap-3">
          <div
            style={{
              width: 38, height: 38, borderRadius: 11,
              background: "linear-gradient(135deg,#7c3aed,#06b6d4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 0 16px rgba(124,58,237,0.5)", flexShrink: 0,
            }}
          >
            <Zap size={20} color="white" />
          </div>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800, fontSize: 20,
              background: "linear-gradient(90deg,#a78bfa,#67e8f9)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              letterSpacing: "-0.02em",
            }}
            className="hidden sm:block"
          >
            StandardChat
          </span>
        </div>
      </div>

      {/* CENTER — active room */}
      {activeRoom && (
        <div
          className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2"
          style={{ maxWidth: 260 }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#f0f0ff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {activeRoom.name || "Chat"}
            </div>
            {activeRoom.type === "group" && (
              <div style={{ fontSize: 12, color: "rgba(167,139,250,0.5)", marginTop: 1 }}>
                {activeRoom.memberCount || 0} members
              </div>
            )}
          </div>
        </div>
      )}

      {/* RIGHT — actions + user */}
      <div className="flex items-center gap-3">
        {/* New group */}
        <button
          onClick={onJoinClick}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "9px 18px", borderRadius: 12, cursor: "pointer",
            background: "rgba(124,58,237,0.18)",
            border: "1px solid rgba(124,58,237,0.35)",
            color: "#a78bfa", fontSize: 14, fontWeight: 600,
            transition: "all 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(124,58,237,0.32)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(124,58,237,0.18)"; }}
        >
          <Plus size={17} />
          <span className="hidden sm:inline">New Group</span>
        </button>

        {/* Group-specific buttons */}
        {activeRoom?.type === "group" && (
          <>
            <button
              onClick={onShowMembers}
              title="View members"
              style={{
                width: 42, height: 42, borderRadius: 12, cursor: "pointer",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(124,58,237,0.2)",
                color: "#a78bfa", display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(124,58,237,0.18)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
            >
              <Users size={18} />
            </button>
            <button
              onClick={onLeaveClick}
              title="Leave group"
              style={{
                width: 42, height: 42, borderRadius: 12, cursor: "pointer",
                background: "rgba(244,63,94,0.08)",
                border: "1px solid rgba(244,63,94,0.2)",
                color: "#fb7185", display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(244,63,94,0.18)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(244,63,94,0.08)"; }}
            >
              <DoorOpen size={18} />
            </button>
          </>
        )}

        {/* User avatar dropdown */}
        {currentUser && (
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowMenu(v => !v)}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "6px 10px", borderRadius: 12, cursor: "pointer",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(124,58,237,0.2)",
                transition: "all 0.2s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.09)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
            >
              {currentUser.profileImage ? (
                <img
                  src={currentUser.profileImage}
                  alt={currentUser.nickName}
                  style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(124,58,237,0.5)", flexShrink: 0 }}
                />
              ) : (
                <div style={{
                  width: 34, height: 34, borderRadius: "50%",
                  background: "linear-gradient(135deg,#7c3aed,#06b6d4)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: 15, color: "white",
                  border: "2px solid rgba(124,58,237,0.4)", flexShrink: 0,
                }}>
                  {currentUser.nickName?.[0]?.toUpperCase() || "?"}
                </div>
              )}
              <span
                className="hidden sm:block"
                style={{ fontSize: 14, fontWeight: 500, color: "#e0e0ff", maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              >
                {currentUser.nickName}
              </span>
              <ChevronDown size={15} color="rgba(167,139,250,0.6)" />
            </button>

            {showMenu && (
              <div style={{
                position: "absolute", right: 0, top: "calc(100% + 10px)",
                background: "#181830", border: "1px solid rgba(124,58,237,0.3)",
                borderRadius: 16, boxShadow: "0 16px 50px rgba(0,0,0,0.6)",
                width: 190, overflow: "hidden", zIndex: 100,
              }}>
                <button
                  onClick={() => { onEditClick(); setShowMenu(false); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    width: "100%", padding: "14px 18px",
                    background: "none", border: "none", cursor: "pointer",
                    color: "#e0e0ff", fontSize: 14, fontWeight: 500,
                    transition: "background 0.15s", textAlign: "left",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(124,58,237,0.15)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "none"; }}
                >
                  <Edit size={16} color="#a78bfa" /> Edit Profile
                </button>
                <div style={{ height: 1, background: "rgba(124,58,237,0.15)", margin: "0 14px" }} />
                <button
                  onClick={() => { onLogout(); setShowMenu(false); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    width: "100%", padding: "14px 18px",
                    background: "none", border: "none", cursor: "pointer",
                    color: "#fb7185", fontSize: 14, fontWeight: 500,
                    transition: "background 0.15s", textAlign: "left",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(244,63,94,0.1)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "none"; }}
                >
                  <LogOut size={16} /> Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}