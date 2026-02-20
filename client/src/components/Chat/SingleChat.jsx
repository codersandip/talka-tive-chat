import React, { useEffect, useState, useRef } from "react";
import { ChatState } from "../../Context/ChatProvider";
import axios from "axios";
import io from "socket.io-client";
import API_URL from "../../config/api";

const ENDPOINT = API_URL; // configured via VITE_API_URL in .env

const SingleChat = ({ fetchAgain, setFetchAgain, isCollapsed, setIsCollapsed }) => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newMessage, setNewMessage] = useState("");
    const [socketConnected, setSocketConnected] = useState(false);
    const [typing, setTyping] = useState(false);
    const [istyping, setIsTyping] = useState(false);
    const [file, setFile] = useState(null);
    const [uploadPreview, setUploadPreview] = useState(null);
    const [selectedMedia, setSelectedMedia] = useState(null);
    const [dragging, setDragging] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);

    const socket = useRef(null);
    const selectedChatCompare = useRef(null);
    const messagesEndRef = useRef(null);
    const attachmentMenuRef = useRef(null);
    const imageInputRef = useRef(null);
    const videoInputRef = useRef(null);
    const audioInputRef = useRef(null);
    const docInputRef = useRef(null);

    const { selectedChat, user, notification, setNotification } = ChatState();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (attachmentMenuRef.current && !attachmentMenuRef.current.contains(event.target)) {
                if (!event.target.closest('.file-input-wrapper')) {
                    setShowAttachmentMenu(false);
                }
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fetchMessages = async () => {
        if (!selectedChat) return;

        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            setLoading(true);

            const { data } = await axios.get(
                `${ENDPOINT}/api/message/${selectedChat._id}`,
                config
            );
            setMessages(data);
            setLoading(false);

            if (socket.current) {
                socket.current.emit("join chat", selectedChat._id);
            }
            markAsRead();
        } catch (error) {
            alert("Error Occurred! Failed to Load the Messages");
        }
    };

    const markAsRead = async () => {
        if (!selectedChat) return;
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            await axios.put(`${ENDPOINT}/api/message/${selectedChat._id}/read`, {}, config);
            if (socket.current) {
                socket.current.emit("read_message", { chatId: selectedChat._id, userId: user._id });
            }
        } catch (error) { }
    };

    const handleFileUpload = async (e) => {
        const selectedFile = e.target.files ? e.target.files[0] : e.dataTransfer.files[0];
        if (!selectedFile) return;

        // Revoke old preview if exists
        if (uploadPreview) URL.revokeObjectURL(uploadPreview);

        const previewUrl = URL.createObjectURL(selectedFile);
        setFile(selectedFile);
        setUploadPreview(previewUrl);
        setShowAttachmentMenu(false);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragover") {
            setDragging(true);
        } else if (e.type === "dragleave" || e.type === "drop") {
            setDragging(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
        handleFileUpload(e);
    };

    const sendMessage = async (event) => {
        if ((event.key === "Enter" || event.type === "click") && (newMessage || file)) {
            if (socket.current) {
                socket.current.emit("stop typing", selectedChat._id);
            }
            try {
                const formData = new FormData();
                formData.append("chatId", selectedChat._id);
                if (newMessage) formData.append("content", newMessage);
                if (file) formData.append("file", file);

                const config = {
                    headers: {
                        Authorization: `Bearer ${user.token}`,
                    },
                };

                const { data } = await axios.post(
                    `${ENDPOINT}/api/message`,
                    formData,
                    config
                );

                setNewMessage("");
                setFile(null);
                if (uploadPreview) {
                    URL.revokeObjectURL(uploadPreview);
                    setUploadPreview(null);
                }

                if (socket.current) {
                    socket.current.emit("new message", data);
                }
                setMessages([...messages, data]);
            } catch (error) {
                alert(error.response?.data?.message || "Error Occurred! Failed to send the Message");
            }
        }
    };

    // Cleanup Blob URLs on unmount
    useEffect(() => {
        return () => {
            if (uploadPreview) URL.revokeObjectURL(uploadPreview);
        };
    }, [uploadPreview]);

    useEffect(() => {
        socket.current = io(ENDPOINT);
        socket.current.emit("setup", user);
        socket.current.on("connected", () => setSocketConnected(true));
        socket.current.on("typing", () => setIsTyping(true));
        socket.current.on("stop typing", () => setIsTyping(false));

        socket.current.on("message_read_update", (data) => {
            if (selectedChatCompare.current && selectedChatCompare.current._id === data.chatId) {
                setMessages((prev) =>
                    prev.map((m) => {
                        if (m.sender !== user._id && !m.readBy.includes(data.userId)) {
                            return { ...m, readBy: [...m.readBy, data.userId] };
                        }
                        return m;
                    })
                );
            }
        });

        socket.current.on("reaction_update", (data) => {
            if (selectedChatCompare.current) {
                setMessages((prev) =>
                    prev.map((m) => {
                        if (m._id === data.messageId) {
                            return { ...m, reactions: data.reactions };
                        }
                        return m;
                    })
                );
            }
        });

        return () => {
            if (socket.current) {
                socket.current.disconnect();
            }
        };
    }, [user]);

    useEffect(() => {
        fetchMessages();
        selectedChatCompare.current = selectedChat;
    }, [selectedChat]);

    useEffect(() => {
        if (!socket.current) return;

        const handleMessageReceived = (newMessageRecieved) => {
            if (
                !selectedChatCompare.current ||
                selectedChatCompare.current._id !== newMessageRecieved.chat._id
            ) {
                if (!notification.includes(newMessageRecieved)) {
                    setNotification([newMessageRecieved, ...notification]);
                    setFetchAgain(!fetchAgain);
                }
            } else {
                setMessages((prevMessages) => [...prevMessages, newMessageRecieved]);
                markAsRead();
            }
        };

        socket.current.on("message recieved", handleMessageReceived);

        return () => {
            socket.current.off("message recieved", handleMessageReceived);
        };
    }, [notification, fetchAgain, setFetchAgain]);

    const typingHandler = (e) => {
        setNewMessage(e.target.value);

        if (!socketConnected || !socket.current) return;

        if (!typing) {
            setTyping(true);
            socket.current.emit("typing", selectedChat._id);
        }
        let lastTypingTime = new Date().getTime();
        var timerLength = 3000;
        setTimeout(() => {
            var timeNow = new Date().getTime();
            var timeDiff = timeNow - lastTypingTime;
            if (timeDiff >= timerLength && typing) {
                socket.current.emit("stop typing", selectedChat._id);
                setTyping(false);
            }
        }, timerLength);
    };

    const getSenderStatus = (loggedUser, users) => {
        const sender = users[0]._id === loggedUser._id ? users[1] : users[0];
        return sender.isOnline ? "Online" : null;
    };

    const getSender = (loggedUser, users) => {
        if (!users || users.length < 2) return "Unknown";
        return users[0]._id === loggedUser._id ? users[1].name : users[0].name;
    };

    const getSenderAvatar = (loggedUser, users) => {
        const sender = users[0]._id === loggedUser._id ? users[1] : users[0];
        return sender.avatar;
    };

    const handleReaction = async (messageId, emoji) => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.post(`${ENDPOINT}/api/message/reaction`, { messageId, emoji }, config);

            setMessages((prev) =>
                prev.map((m) => (m._id === messageId ? { ...m, reactions: data.reactions } : m))
            );

            if (socket.current) {
                socket.current.emit("message_reaction", {
                    chatId: selectedChat._id,
                    messageId,
                    reactions: data.reactions
                });
            }
        } catch (error) {
            console.error("Failed to add reaction", error);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, istyping]);

    return (
        <div
            className="single-chat"
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
        >
            {dragging && (
                <div className="drag-overlay">
                    <div className="drag-content">
                        <span>📥</span>
                        <p>Drop file here to upload</p>
                    </div>
                </div>
            )}
            {selectedChat ? (
                <>
                    <div className="chat-header">
                        <button className="toggle-sidebar" onClick={() => setIsCollapsed(!isCollapsed)}>
                            {isCollapsed ? "➡" : "⬅"}
                        </button>
                        <img
                            src={!selectedChat.isGroupChat ? getSenderAvatar(user, selectedChat.users) : "https://cdn-icons-png.flaticon.com/512/166/166258.png"}
                            className="avatar"
                            alt="chat-avatar"
                        />
                        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            {isSearching ? (
                                <input
                                    type="text"
                                    className="search-messages-input"
                                    placeholder="Search messages..."
                                    autoFocus
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            ) : (
                                <div>
                                    <div style={{ fontWeight: "bold" }}>
                                        {!selectedChat.isGroupChat
                                            ? getSender(user, selectedChat.users)
                                            : selectedChat.chatName}
                                    </div>
                                    {(!selectedChat.isGroupChat && getSenderStatus(user, selectedChat.users)) && (
                                        <div style={{ fontSize: "12px", color: "var(--primary)" }}>
                                            🟢 Online
                                        </div>
                                    )}
                                </div>
                            )}
                            <button
                                className="icon-button"
                                onClick={() => {
                                    setIsSearching(!isSearching);
                                    if (isSearching) setSearchQuery("");
                                }}
                            >
                                {isSearching ? "✕" : "🔍"}
                            </button>
                        </div>
                    </div>
                    <div className="message-container">
                        {loading ? (
                            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
                                <div className="loader" />
                            </div>
                        ) : (
                            <div className="messages">
                                {messages
                                    .filter(m =>
                                        m.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                        m.fileUrl?.toLowerCase().includes(searchQuery.toLowerCase())
                                    )
                                    .map((m) => {
                                        const isSent = m.sender._id.toString() === user._id.toString();
                                        return (
                                            <div
                                                key={m._id}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "flex-end",
                                                    gap: "10px",
                                                    alignSelf: isSent ? "flex-end" : "flex-start",
                                                    marginBottom: "8px",
                                                    flexDirection: isSent ? "row-reverse" : "row"
                                                }}
                                            >
                                                <img
                                                    src={m.sender.avatar}
                                                    className="avatar"
                                                    style={{ width: "32px", height: "32px" }}
                                                    alt="avatar"
                                                />
                                                <div className={`message ${isSent ? "sent" : "recieved"}`}>
                                                    {m.fileUrl && (
                                                        m.fileType === "image" ? (
                                                            <img
                                                                src={m.fileUrl}
                                                                alt="sent-file"
                                                                className="message-image"
                                                                onClick={() => setSelectedMedia(m.fileUrl)}
                                                            />
                                                        ) : m.fileType === "video" ? (
                                                            <video
                                                                src={m.fileUrl}
                                                                controls
                                                                className="message-video"
                                                            />
                                                        ) : m.fileType === "audio" ? (
                                                            <audio
                                                                src={m.fileUrl}
                                                                controls
                                                                className="message-audio"
                                                            />
                                                        ) : (
                                                            <a href={m.fileUrl} target="_blank" rel="noreferrer" className="file-link">
                                                                📄 {m.fileUrl.split('-').pop()}
                                                            </a>
                                                        )
                                                    )}
                                                    {m.content && <div className="message-content">{m.content}</div>}

                                                    {m.reactions?.length > 0 && (
                                                        <div className="reactions-display">
                                                            {[...new Set(m.reactions.map(r => r.emoji))].map((emoji, i) => (
                                                                <span key={i}>{emoji}</span>
                                                            ))}
                                                            <span className="reaction-count">{m.reactions.length}</span>
                                                        </div>
                                                    )}

                                                    <div className="message-meta">
                                                        <div className="message-time">
                                                            {new Date(m.createdAt).toLocaleTimeString([], {
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            })}
                                                        </div>
                                                        {isSent && (
                                                            <div className={`message-status ${m.readBy?.length > 0 ? "read" : ""}`}>
                                                                {m.readBy?.length > 0 ? "✔✔" : "✔"}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="reaction-picker">
                                                        {["❤️", "👍", "😂", "😮", "🔥"].map(emoji => (
                                                            <span
                                                                key={emoji}
                                                                onClick={() => handleReaction(m._id, emoji)}
                                                                className={m.reactions?.some(r => r.user?._id === user._id && r.emoji === emoji) ? "active" : ""}
                                                            >
                                                                {emoji}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                <div ref={messagesEndRef} />
                            </div>
                        )}
                        {istyping && (
                            <div style={{ fontSize: "12px", color: "var(--text-secondary)", padding: "4px 16px", fontStyle: "italic" }}>
                                typing…
                            </div>
                        )}
                    </div>
                    <div className="message-input-container">
                        {uploadPreview && (
                            <div className="upload-preview">
                                {file?.type.startsWith("image/") ? (
                                    <div className="preview-image-wrapper">
                                        <img src={uploadPreview} alt="upload-preview" />
                                        <button className="remove-preview" onClick={() => {
                                            URL.revokeObjectURL(uploadPreview);
                                            setUploadPreview(null);
                                            setFile(null);
                                        }}>✕</button>
                                    </div>
                                ) : (
                                    <div className="preview-file-wrapper">
                                        <span>
                                            {file?.type.startsWith("video/") ? "🎥" :
                                                file?.type.startsWith("audio/") ? "🎵" : "📄"}
                                            {file?.name}
                                        </span>
                                        <button className="remove-preview" onClick={() => {
                                            URL.revokeObjectURL(uploadPreview);
                                            setUploadPreview(null);
                                            setFile(null);
                                        }}>✕</button>
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="message-input">
                            <div className="file-input-wrapper">
                                <button
                                    className={`icon-button ${showAttachmentMenu ? "active" : ""}`}
                                    onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                                    title="Attach Files"
                                    type="button"
                                >
                                    📂
                                </button>

                                {showAttachmentMenu && (
                                    <div className="attachment-menu" ref={attachmentMenuRef}>
                                        <button onClick={() => imageInputRef.current.click()} type="button">
                                            <span>🖼️</span> Image
                                        </button>
                                        <button onClick={() => videoInputRef.current.click()} type="button">
                                            <span>🎥</span> Video
                                        </button>
                                        <button onClick={() => audioInputRef.current.click()} type="button">
                                            <span>🎵</span> Audio
                                        </button>
                                        <button onClick={() => docInputRef.current.click()} type="button">
                                            <span>📄</span> Document
                                        </button>
                                    </div>
                                )}

                                <input
                                    type="file"
                                    hidden
                                    ref={imageInputRef}
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                />
                                <input
                                    type="file"
                                    hidden
                                    ref={videoInputRef}
                                    accept="video/*"
                                    onChange={handleFileUpload}
                                />
                                <input
                                    type="file"
                                    hidden
                                    ref={audioInputRef}
                                    accept="audio/*"
                                    onChange={handleFileUpload}
                                />
                                <input
                                    type="file"
                                    hidden
                                    ref={docInputRef}
                                    accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx"
                                    onChange={handleFileUpload}
                                />
                            </div>
                            <input
                                type="text"
                                placeholder="Enter a message..."
                                value={newMessage}
                                onChange={typingHandler}
                                onKeyDown={sendMessage}
                            />
                            <button className="send-button" onClick={sendMessage}>
                                ➤
                            </button>
                        </div>
                    </div>

                    {selectedMedia && (
                        <div className="modal-overlay" onClick={() => { setSelectedMedia(null); setZoom(1); setRotation(0); }}>
                            <div className="modal-content media-view" onClick={(e) => e.stopPropagation()}>
                                <div className="media-actions">
                                    <button className="icon-button" onClick={() => setZoom(prev => Math.min(prev + 0.2, 3))} title="Zoom In">➕</button>
                                    <button className="icon-button" onClick={() => setZoom(prev => Math.max(prev - 0.2, 0.5))} title="Zoom Out">➖</button>
                                    <button className="icon-button" onClick={() => setRotation(prev => prev + 90)} title="Rotate">🔄</button>
                                    <a
                                        href={selectedMedia}
                                        download
                                        target="_blank"
                                        rel="noreferrer"
                                        className="icon-button"
                                        style={{ color: "white", fontSize: "1.5rem" }}
                                    >
                                        📥
                                    </a>
                                    <button className="close-button" onClick={() => { setSelectedMedia(null); setZoom(1); setRotation(0); }} style={{ color: "white" }}>✕</button>
                                </div>
                                <div style={{ overflow: "hidden", borderRadius: "8px", display: "flex", justifyContent: "center", alignItems: "center" }}>
                                    <img
                                        src={selectedMedia}
                                        alt="media"
                                        style={{
                                            maxWidth: "100%",
                                            maxHeight: "80vh",
                                            borderRadius: "8px",
                                            transform: `scale(${zoom}) rotate(${rotation}deg)`,
                                            transition: "transform 0.3s ease"
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="no-chat">
                    <h1>Talk-A-Tive</h1>
                    <p>Select a chat to start messaging</p>
                </div>
            )}
        </div>
    );
};

export default SingleChat;
