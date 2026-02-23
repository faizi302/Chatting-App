// api.js
const API_URL = "http://localhost:5000/api";

const handleResponse = async (res) => {
  if (!res.ok) {
    const text = await res.text();
    console.error("Server Error:", text);
    return null;
  }
  return res.json();
};

export const getAllUsers = async () => {
  const res = await fetch(`${API_URL}/users`);
  return await handleResponse(res) || [];
};

export const createOrGetUser = async (data) => {
  const res = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return await handleResponse(res);
};

export const updateUser = async (id, data) => {
  const res = await fetch(`${API_URL}/users/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return await handleResponse(res);
};

export const getUserById = async (id) => {
  const res = await fetch(`${API_URL}/users/${id}`);
  return await handleResponse(res);
};

export const createOrGetRoom = async (payload) => {
  const res = await fetch(`${API_URL}/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return await handleResponse(res);
};

export const updateRoom = async (id, payload) => {
  const res = await fetch(`${API_URL}/rooms/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return await handleResponse(res);
};

export const getUserRooms = async (userId) => {
  if (!userId) return [];
  const res = await fetch(`${API_URL}/rooms/user/${userId}`);
  return await handleResponse(res) || [];
};

export const getMessagesByRoom = async (roomId) => {
  const res = await fetch(`${API_URL}/messages/${roomId}`);
  return await handleResponse(res) || [];
};

// --- api for the handle file

export const uploadFile = async(file) => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_URL}/upload`,{
        method: "POST",
        body: formData,
    });

    return await handleResponse(res);
}