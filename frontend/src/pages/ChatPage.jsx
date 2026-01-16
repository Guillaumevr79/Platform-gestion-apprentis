import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { useChat } from "../context/ChatContext.jsx";
import {
  listChatContacts,
  listChatConversations,
  getOrCreateConversation,
  listConversationMessages,
  deleteConversation,
  sendChatMessage,
  uploadChatFile,
  markConversationRead,
} from "../api/chat.js";
import { downloadFile } from "../utils/fileDownload.js";
import "../styles/chat.css";

export default function ChatPage() {
  const { token, user } = useAuth();
  const { setUnreadCount, incomingMessage } = useChat();
  const [contacts, setContacts] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [contactSearch, setContactSearch] = useState("");
  const [showContacts, setShowContacts] = useState(false);
  const [conversationSearch, setConversationSearch] = useState("");
  const messagesEndRef = useRef(null);

  const sortedConversations = useMemo(() => {
    return [...conversations].sort((a, b) => {
      const aDate = a.last_message?.created_at
        ? new Date(a.last_message.created_at)
        : 0;
      const bDate = b.last_message?.created_at
        ? new Date(b.last_message.created_at)
        : 0;
      return bDate - aDate;
    });
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    const query = conversationSearch.trim().toLowerCase();
    if (!query) return sortedConversations;
    return sortedConversations.filter((convo) => {
      const name = convo.contact.full_name.toLowerCase();
      const email = convo.contact.email.toLowerCase();
      const preview = convo.last_message?.content?.toLowerCase() || "";
      return name.includes(query) || email.includes(query) || preview.includes(query);
    });
  }, [sortedConversations, conversationSearch]);

  const getConversationStatus = (convo) => {
    const draftKey = `chat:draft:${convo.id}`;
    const draft = localStorage.getItem(draftKey);
    if (draft && draft.trim()) {
      return { label: "BROUILLON", className: "draft" };
    }
    const lastSenderId = Number(convo.last_message?.sender_id);
    const currentId = Number(user?.id);
    if (lastSenderId && currentId && lastSenderId === currentId) {
      const isRead = Boolean(convo.last_message?.read_at);
      return { label: isRead ? "Vu" : "Envoyé", className: "sent" };
    }
    return { label: "Reçu", className: "received" };
  };

  const filteredContacts = useMemo(() => {
    const query = contactSearch.trim().toLowerCase();
    if (!query) return contacts;
    return contacts.filter((contact) => {
      return (
        contact.full_name.toLowerCase().includes(query) ||
        contact.email.toLowerCase().includes(query)
      );
    });
  }, [contacts, contactSearch]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [contactsData, convoData] = await Promise.all([
          listChatContacts(token),
          listChatConversations(token),
        ]);
        setContacts(contactsData);
        setConversations(convoData.filter((c) => c.last_message));
      } catch (err) {
        setError("Impossible de charger la messagerie.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (token) load();
  }, [token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (activeConversation) {
      setShowContacts(false);
      const draftKey = `chat:draft:${activeConversation.id}`;
      const saved = localStorage.getItem(draftKey);
      setMessageText(saved ?? "");
    }
  }, [activeConversation]);

  useEffect(() => {
    if (!activeConversation) return;
    const draftKey = `chat:draft:${activeConversation.id}`;
    if (messageText) {
      localStorage.setItem(draftKey, messageText);
    } else {
      localStorage.removeItem(draftKey);
    }
  }, [messageText, activeConversation]);

  useEffect(() => {
    if (!incomingMessage) return;
    const { conversationId, message } = incomingMessage;
    if (activeConversation?.id === conversationId) {
      setMessages((prev) => {
        if (prev.find((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
      markConversationRead(conversationId, token)
        .then((res) => setUnreadCount(res.unread_count || 0))
        .catch(() => {});
    } else {
      refreshConversations();
    }
  }, [incomingMessage]);

  const openConversation = async (conversation) => {
    setActiveConversation(conversation);
    setError(null);
    try {
      const items = await listConversationMessages(conversation.id, token);
      setMessages(items);
      const res = await markConversationRead(conversation.id, token);
      setUnreadCount(res.unread_count || 0);
    } catch (err) {
      setError("Impossible de charger les messages.");
      console.error(err);
    }
  };

  const startConversationWith = async (contact) => {
    setError(null);
    try {
      const convo = await getOrCreateConversation(contact.id, token);
      setActiveConversation(convo);
      setMessages([]);
      setShowContacts(false);
    } catch (err) {
      setError("Impossible de demarrer la conversation.");
      console.error(err);
    }
  };

  const refreshConversations = async (focusId) => {
    const convoData = await listChatConversations(token);
    setConversations(convoData.filter((c) => c.last_message));
    if (focusId) {
      const found = convoData.find((c) => c.id === focusId);
      if (found) setActiveConversation(found);
    }
  };

  const handleDeleteConversation = async (convoId) => {
    if (!window.confirm("Supprimer cette conversation ?")) return;
    try {
      await deleteConversation(convoId, token);
      setConversations((prev) => prev.filter((c) => c.id !== convoId));
      localStorage.removeItem(`chat:draft:${convoId}`);
      if (activeConversation?.id === convoId) {
        setActiveConversation(null);
        setMessages([]);
      }
    } catch (err) {
      setError("Impossible de supprimer la conversation.");
      console.error(err);
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (!activeConversation || (!messageText.trim() && !attachment)) {
      return;
    }
    setSending(true);
    try {
      let filePayload = {};
      if (attachment) {
        const upload = await uploadChatFile(attachment, token);
        filePayload = {
          file_url: upload.file_url,
          file_name: upload.file_name,
          file_type: attachment.type || null,
        };
      }
      const payload = {
        content: messageText.trim() || null,
        ...filePayload,
      };
      const message = await sendChatMessage(
        activeConversation.id,
        payload,
        token
      );
      localStorage.removeItem(`chat:draft:${activeConversation.id}`);
      setMessages((prev) => [...prev, message]);
      setMessageText("");
      setAttachment(null);
      await refreshConversations(activeConversation.id);
    } catch (err) {
      setError("Impossible d'envoyer le message.");
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.trim().split(" ").filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  const renderMessage = (msg) => {
    const isMine = Number(msg.sender_id) === Number(user?.id);
    const contactName = activeConversation?.contact?.full_name || "Contact";
    const initials = getInitials(contactName);
    return (
      <div
        key={msg.id}
        className={`chat-row ${isMine ? "outgoing" : "incoming"}`}
      >
        {!isMine && <div className="avatar">{initials}</div>}
        <div className={`chat-bubble ${isMine ? "mine" : ""}`}>
          {!isMine && <span className="sender-name">{contactName}</span>}
          {msg.content && <p>{msg.content}</p>}
          {msg.file_url && (
            <button
              type="button"
              className="file-link"
              onClick={() =>
                downloadFile(
                  msg.file_url,
                  msg.file_name || "piece-jointe",
                  token
                )
              }
            >
              {msg.file_name || "Piece jointe"}
            </button>
          )}
          <span className="meta">
            {msg.created_at
              ? new Date(msg.created_at).toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : ""}
            {isMine && (
              <span className="read-status">
                {" • "}
                {msg.read_at ? "VU" : "ENVOYE"}
              </span>
            )}
          </span>
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="chat-page">Chargement...</div>;
  }

  return (
    <div className="chat-page">
      <aside className="chat-sidebar">
        <h2>Messagerie</h2>
        <div className="chat-section">
          <h3>Conversations</h3>
          <input
            className="conversation-search"
            type="search"
            placeholder="Rechercher une conversation"
            value={conversationSearch}
            onChange={(e) => setConversationSearch(e.target.value)}
          />
          <div className="chat-list">
            {filteredConversations.length === 0 && (
              <p className="empty">Aucune conversation.</p>
            )}
            {filteredConversations.map((convo) => {
              const status = getConversationStatus(convo);
              return (
                <button
                  key={convo.id}
                  className={`chat-item ${
                    activeConversation?.id === convo.id ? "active" : ""
                  }`}
                  onClick={() => openConversation(convo)}
                  type="button"
                >
                  <div className="chat-item-header">
                    <strong>{convo.contact.full_name}</strong>
                    <span className="role">{convo.contact.role}</span>
                  </div>
                  <div className="chat-item-meta">
                    {convo.last_message?.content && (
                      <span className="preview">
                        {convo.last_message.content}
                      </span>
                    )}
                    <span className={`status-pill ${status.className}`}>
                      {status.label}
                    </span>
                  </div>
                  {convo.unread_count > 0 && (
                    <span className="badge">{convo.unread_count}</span>
                  )}
                  <button
                    type="button"
                    className="chat-item-delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteConversation(convo.id);
                    }}
                    aria-label="Supprimer la conversation"
                    title="Supprimer"
                  >
                    ✕
                  </button>
                </button>
              );
            })}
          </div>
        </div>
        <div className="chat-section">
          <div className="chat-section-header">
            <h3>Nouvelle discussion</h3>
            <button
              className="new-chat-btn"
              type="button"
              onClick={() => setShowContacts(true)}
              title="Nouvelle discussion"
            >
              +
            </button>
          </div>
        </div>
      </aside>

      <section className="chat-main">
        {error && <div className="chat-error">{error}</div>}
        {!activeConversation ? (
          <div className="chat-empty">
            <h3>Selectionne un contact</h3>
            <p>Demarre une conversation avec un membre de ton etablissement.</p>
          </div>
        ) : (
          <>
            <header className="chat-header">
              <div>
                <h3>{activeConversation.contact.full_name}</h3>
                <span>{activeConversation.contact.role}</span>
              </div>
            </header>
            <div className="chat-messages">
              {messages.map(renderMessage)}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-input" onSubmit={handleSend}>
              <div className="chat-compose">
                <textarea
                  rows="2"
                  placeholder="Ecrire un message..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                />
                <label
                  htmlFor="chat-attachment"
                  className="attachment-btn"
                  title="Joindre un fichier"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21.44 11.05 12.25 20.24a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 1 1-2.83-2.83l8.49-8.48"></path>
                  </svg>
                </label>
                <input
                  type="file"
                  id="chat-attachment"
                  onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                  style={{ display: "none" }}
                />
              </div>
              <div className="chat-input-actions">
                {attachment && (
                  <span className="attachment-name">{attachment.name}</span>
                )}
                <button type="submit" disabled={sending}>
                  {sending ? "Envoi..." : "Envoyer"}
                </button>
              </div>
            </form>
          </>
        )}
        {showContacts && (
          <div className="chat-modal" onClick={() => setShowContacts(false)}>
            <div
              className="chat-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="chat-modal-header">
                <h3>Choisir un destinataire</h3>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setShowContacts(false)}
                >
                  ✕
                </button>
              </div>
              <input
                type="search"
                placeholder="Rechercher un contact"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
              />
              <div className="chat-list">
                {filteredContacts.length === 0 && (
                  <p className="empty">Aucun contact correspondant.</p>
                )}
                {filteredContacts.map((contact) => (
                  <button
                    key={contact.id}
                    className="chat-item"
                    onClick={() => startConversationWith(contact)}
                    type="button"
                  >
                    <div>
                      <strong>{contact.full_name}</strong>
                      <span className="role">{contact.role}</span>
                    </div>
                    <span className="preview">{contact.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
