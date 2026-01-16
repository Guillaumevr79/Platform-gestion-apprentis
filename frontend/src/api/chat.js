import { apiFetch } from "./client";

export function listChatContacts(token) {
  return apiFetch("/chat/contacts", { token });
}

export function listChatConversations(token) {
  return apiFetch("/chat/conversations", { token });
}

export function getOrCreateConversation(userId, token) {
  return apiFetch(`/chat/conversations/with/${userId}`, { method: "POST", token });
}

export function listConversationMessages(conversationId, token) {
  return apiFetch(`/chat/conversations/${conversationId}/messages`, { token });
}

export function deleteConversation(conversationId, token) {
  return apiFetch(`/chat/conversations/${conversationId}`, {
    method: "DELETE",
    token,
  });
}

export function sendChatMessage(conversationId, payload, token) {
  return apiFetch(`/chat/conversations/${conversationId}/messages`, {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export function markConversationRead(conversationId, token) {
  return apiFetch(`/chat/conversations/${conversationId}/read`, {
    method: "POST",
    token,
  });
}

export function getUnreadCount(token) {
  return apiFetch("/chat/unread-count", { token });
}

export function uploadChatFile(file, token) {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch("/uploads/upload", {
    method: "POST",
    token,
    body: formData,
    isFormData: true,
  });
}
