// App.jsx
import React, { useState, useEffect } from "react";
import io from "socket.io-client";
import Sidebar from './layout/Sidebar';
import ChatDashboard from "./components/ChatDashboard";
import Header from "./layout/Header";
import Footer from "./layout/Footer";
import NicknameModal from "./components/NicknameModal";
import JoinModal from "./components/JoinModal";
import LeaveRoomModal from "./components/LeaveRoomModal";
import EditGroupModal from "./components/EditGroupModal";
import ReaderListModal from "./components/ReaderListModal";
import GroupMembersModal from "./components/GroupMembersModal";
import {
  getAllUsers, createOrGetUser, getUserRooms,
  getMessagesByRoom, createOrGetRoom, updateUser, getUserById,
} from "./api/api";

const socket = io("http://localhost:5000");

function App() {
  const [currentUser, setCurrentUser]           = useState(null);
  const [showNicknameModal, setShowNicknameModal] = useState(true);
  const [isEditProfile, setIsEditProfile]         = useState(false);
  const [allUsers, setAllUsers]                   = useState([]);
  const [usersMap, setUsersMap]                   = useState({});
  const [onlineMap, setOnlineMap]                 = useState({});
  const [myRooms, setMyRooms]                     = useState([]);
  const [activeRoom, setActiveRoom]               = useState(null);
  const [messages, setMessages]                   = useState([]);
  const [typingUsers, setTypingUsers]             = useState([]);
  const [showJoinModal, setShowJoinModal]         = useState(false);
  const [showLeaveModal, setShowLeaveModal]       = useState(false);
  const [showEditGroupModal, setShowEditGroupModal] = useState(false);
  const [editingRoom, setEditingRoom]             = useState(null);
  const [showReaderModal, setShowReaderModal]     = useState(false);
  const [readerList, setReaderList]               = useState([]);
  const [showMembersModal, setShowMembersModal]   = useState(false);
  const [sidebarOpen, setSidebarOpen]             = useState(false);

  /* ── Load saved user ── */
  useEffect(() => {
    const stored = localStorage.getItem('chatUser');
    if (stored) {
      const parsed = JSON.parse(stored);
      getUserById(parsed._id).then(user => {
        if (user) { setCurrentUser(user); setShowNicknameModal(false); }
        else { localStorage.removeItem('chatUser'); setShowNicknameModal(true); }
      });
    }
  }, []);

  /* ── Socket events ── */
  useEffect(() => {
    if (!currentUser) return;
    setShowNicknameModal(false);
    socket.emit("login", { userId: currentUser._id });

    const loadData = async () => {
      try {
        const users = await getAllUsers();
        setAllUsers(users);
        const uMap = {};
        users.forEach(u => { uMap[u._id] = { nickName: u.nickName, lastSeen: u.lastSeen, profileImage: u.profileImage || "" }; });
        setUsersMap(uMap);
        const rooms = await getUserRooms(currentUser._id);
        setMyRooms(rooms.map(r => ({ ...r, memberCount: r.members?.length || 1 })) || []);
      } catch (err) { console.error("loadData error:", err); }
    };
    loadData();

    socket.on("online_list", ids => {
      const m = {};
      ids.forEach(id => (m[id] = { status: "online" }));
      setOnlineMap(m);
    });

    socket.on("user_status", ({ userId, status, lastSeen }) => {
      setOnlineMap(prev => ({ ...prev, [userId]: { status, lastSeen: lastSeen ? new Date(lastSeen) : null } }));
      if (lastSeen) setUsersMap(prev => ({ ...prev, [userId]: { ...prev[userId], lastSeen: new Date(lastSeen) } }));
    });

    socket.on("new_message", msg => {
      if (msg.senderId !== currentUser._id) socket.emit("message_delivered", { messageId: msg._id });
      if (msg.roomId === activeRoom?._id) {
        setMessages(prev => [...prev, { ...msg, deliveredCount: msg.deliveredTo?.length || 0, readCount: msg.readBy?.length || 0, reactions: msg.reactions || [] }]);
        if (msg.senderId !== currentUser._id) socket.emit("mark_read", { messageIds: [msg._id], roomId: msg.roomId });
      } else {
        setMyRooms(prev => prev.map(r => r._id === msg.roomId ? { ...r, unreadCount: (r.unreadCount || 0) + 1 } : r));
      }
      setMyRooms(prev =>
        prev.map(r => r._id === msg.roomId ? { ...r, lastActivity: new Date(msg.createdAt) } : r)
          .sort((a, b) => new Date(b.lastActivity || 0) - new Date(a.lastActivity || 0))
      );
    });

    socket.on("typing_users", ({ roomId, typing }) => {
      if (roomId === activeRoom?._id) setTypingUsers(typing);
    });

    socket.on("room_history", history => {
      setMessages(history.map(m => ({ ...m, deliveredCount: m.deliveredTo?.length || 0, readCount: m.readBy?.length || 0, reactions: m.reactions || [] })));
      const undeliveredIds = history.filter(m => m.senderId !== currentUser._id && !m.deliveredTo.includes(currentUser._id)).map(m => m._id);
      const unreadIds      = history.filter(m => m.senderId !== currentUser._id && !m.readBy.includes(currentUser._id)).map(m => m._id);
      if (undeliveredIds.length) socket.emit("mark_delivered", { messageIds: undeliveredIds, roomId: activeRoom._id });
      if (unreadIds.length) {
        socket.emit("mark_read", { messageIds: unreadIds, roomId: activeRoom._id });
        setMyRooms(prev => prev.map(r => r._id === activeRoom._id ? { ...r, unreadCount: 0 } : r));
      }
    });

    socket.on("message_receipt_updated", ({ messageId, deliveredCount, readCount }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, deliveredCount, readCount } : m));
    });

    socket.on("messages_receipts_updated", ({ updatedMessages }) => {
      setMessages(prev => prev.map(m => {
        const u = updatedMessages.find(u => u._id === m._id);
        return u ? { ...m, deliveredCount: u.deliveredCount, readCount: u.readCount } : m;
      }));
    });

    socket.on("reaction_updated", ({ messageId, reactions }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, reactions } : m));
    });

    socket.on("message_readers", ({ messageId, readers }) => {
      setReaderList(readers);
      setShowReaderModal(true);
    });

    socket.on("user_joined_room", ({ roomId, userId }) => {
      setMyRooms(prev => prev.map(r => {
        if (r._id === roomId && !r.members.some(m => (m._id || m) === userId)) {
          return { ...r, members: [...r.members, userId], memberCount: (r.memberCount || 0) + 1 };
        }
        return r;
      }));
    });

    socket.on("room_updated", updatedRoom => {
      setMyRooms(prev => prev.map(r => r._id === updatedRoom._id ? { ...updatedRoom, memberCount: updatedRoom.members?.length || 1 } : r));
      if (activeRoom?._id === updatedRoom._id) setActiveRoom({ ...updatedRoom, memberCount: updatedRoom.members?.length || 1 });
    });

    return () => {
      ["online_list","user_status","new_message","typing_users","room_history",
       "message_receipt_updated","messages_receipts_updated","reaction_updated",
       "message_readers","user_joined_room","room_updated"].forEach(ev => socket.off(ev));
    };
  }, [currentUser, activeRoom?._id]);

  /* ── Handlers ── */
  const handleSaveProfile = async (name, imageUrl) => {
    if (!name.trim()) return;
    if (isEditProfile && currentUser) {
      const updated = await updateUser(currentUser._id, { nickName: name, profileImage: imageUrl });
      if (updated) {
        setCurrentUser(updated);
        localStorage.setItem('chatUser', JSON.stringify(updated));
        setIsEditProfile(false);
        setShowNicknameModal(false);
      }
    } else {
      const user = await createOrGetUser({ nickName: name, profileImage: imageUrl });
      if (user) {
        setCurrentUser(user);
        localStorage.setItem('chatUser', JSON.stringify(user));
        setShowNicknameModal(false);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('chatUser');
    setCurrentUser(null);
    setShowNicknameModal(true);
  };

  const handleEditClick = () => { setIsEditProfile(true); setShowNicknameModal(true); };

  const joinRoomLogic = async room => {
    if (!room) return;
    socket.emit("join_room", { roomId: room._id });
    setActiveRoom({ ...room, memberCount: room.members?.length || 1 });
    const history = await getMessagesByRoom(room._id);
    setMessages(history);
    setTypingUsers([]);
    const updatedRooms = await getUserRooms(currentUser._id);
    setMyRooms(updatedRooms.map(r => ({ ...r, memberCount: r.members?.length || 1 })));
    // Close sidebar on mobile after selecting a room
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleSelectUser = async targetUser => {
    if (targetUser._id === currentUser._id) return;
    const room = await createOrGetRoom({ members: [currentUser._id, targetUser._id], type: "private" });
    if (room) { joinRoomLogic(room); setShowMembersModal(false); }
  };

  const handleJoinGroup = async (name, imageUrl = "") => {
    if (!name.trim()) return;
    const room = await createOrGetRoom({ name, members: [currentUser._id], type: "group", profileImage: imageUrl });
    if (room) joinRoomLogic(room);
  };

  const handleUpdateGroup = async (roomId, name, imageUrl) => {
    const res = await fetch(`http://localhost:5000/api/rooms/${roomId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, profileImage: imageUrl }),
    });
    const updatedRoom = await res.json();
    if (updatedRoom) {
      setMyRooms(prev => prev.map(r => r._id === roomId ? { ...updatedRoom, memberCount: updatedRoom.members?.length || 1 } : r));
      if (activeRoom?._id === roomId) setActiveRoom({ ...updatedRoom, memberCount: updatedRoom.members?.length || 1 });
      socket.emit("room_updated", updatedRoom);
    }
  };

  const handleOpenEditGroup  = room => { setEditingRoom(room); setShowEditGroupModal(true); };
  const handleLeaveConfirm   = () => {
    if (!activeRoom || activeRoom.type !== "group") return;
    socket.emit("leave_room", { roomId: activeRoom._id, userId: currentUser._id });
    setActiveRoom(null); setMessages([]); setTypingUsers([]);
    getUserRooms(currentUser._id).then(rooms => setMyRooms(rooms.map(r => ({ ...r, memberCount: r.members?.length || 1 }))));
    setShowLeaveModal(false);
  };

  const handleRequestReaders = messageId => socket.emit("get_message_readers", { messageId });
  const handleAddReaction    = (messageId, emoji) => socket.emit("add_reaction", { messageId, emoji, userId: currentUser._id });

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden", background: "#09091a" }}>

      {/* ── Modals ── */}
      {showNicknameModal && (
        <NicknameModal
          onSave={handleSaveProfile}
          isEdit={isEditProfile}
          initialName={isEditProfile ? currentUser?.nickName : ""}
          initialImage={isEditProfile ? currentUser?.profileImage : ""}
        />
      )}
      {showJoinModal      && <JoinModal onJoin={handleJoinGroup} close={() => setShowJoinModal(false)} />}
      {showLeaveModal     && <LeaveRoomModal onConfirm={handleLeaveConfirm} close={() => setShowLeaveModal(false)} />}
      {showEditGroupModal && editingRoom && (
        <EditGroupModal room={editingRoom} onUpdate={handleUpdateGroup} close={() => setShowEditGroupModal(false)} />
      )}
      {showReaderModal    && <ReaderListModal readers={readerList} onClose={() => setShowReaderModal(false)} />}
      {showMembersModal   && activeRoom && (
        <GroupMembersModal members={activeRoom.members} usersMap={usersMap} onClose={() => setShowMembersModal(false)} onUserClick={handleSelectUser} />
      )}

      {/* ── Header ── */}
      <Header
        currentUser={currentUser}
        activeRoom={activeRoom}
        onJoinClick={() => setShowJoinModal(true)}
        onLeaveClick={() => activeRoom?.type === "group" && setShowLeaveModal(true)}
        onEditClick={handleEditClick}
        onLogout={handleLogout}
        onShowMembers={() => activeRoom?.type === "group" && setShowMembersModal(true)}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
        sidebarOpen={sidebarOpen}
      />

      {/* ── Middle row ── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", position: "relative" }}>

        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            style={{
              position: "fixed", inset: 0,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(4px)",
              zIndex: 20,
            }}
            className="md:hidden"
          />
        )}

        {/* Sidebar */}
        <Sidebar
          allUsers={allUsers.filter(u => u._id !== currentUser?._id)}
          onlineMap={onlineMap}
          usersMap={usersMap}
          rooms={myRooms}
          onSelectUser={handleSelectUser}
          onSelectRoom={joinRoomLogic}
          activeRoomId={activeRoom?._id}
          currentUserId={currentUser?._id}
          onEditGroup={handleOpenEditGroup}
          isOpen={sidebarOpen}
        />

        {/* Chat */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
          <ChatDashboard
            activeRoom={activeRoom}
            messages={messages}
            currentUser={currentUser}
            socket={socket}
            typingUsers={typingUsers}
            usersMap={usersMap}
            onlineMap={onlineMap}
            onRequestReaders={handleRequestReaders}
            onAddReaction={handleAddReaction}
          />
        </div>
      </div>

      {/* ── Footer ── */}
      <Footer />
    </div>
  );
}

export default App;