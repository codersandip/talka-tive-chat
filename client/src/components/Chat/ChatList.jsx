import React, { useEffect, useState } from "react";
import axios from "axios";
import { ChatState } from "../../Context/ChatProvider";
import io from "socket.io-client";
import API_URL from "../../config/api";

const ChatList = ({ fetchAgain }) => {
    const [loggedUser, setLoggedUser] = useState();
    const [tab, setTab] = useState("chats");
    const [allUsers, setAllUsers] = useState([]);

    // Group modal state
    const [showGroupModal, setShowGroupModal] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [groupSearch, setGroupSearch] = useState("");
    const [groupSearchResult, setGroupSearchResult] = useState([]);
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [creating, setCreating] = useState(false);

    const { selectedChat, setSelectedChat, user, chats, setChats } = ChatState();

    const fetchChats = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get(`${API_URL}/api/chat`, config);
            setChats(data);
        } catch (error) {
            alert("Error Occurred! Failed to Load the chats");
        }
    };

    const fetchAllUsers = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get(`${API_URL}/api/user`, config);
            setAllUsers(data);
        } catch (error) {
            alert("Error Occurred! Failed to load users");
        }
    };

    const accessChat = async (userId) => {
        try {
            const config = {
                headers: {
                    "Content-type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.post(`${API_URL}/api/chat`, { userId }, config);
            if (!chats.find((c) => c._id === data._id)) setChats([data, ...chats]);
            setSelectedChat(data);
            setTab("chats");
        } catch (error) {
            alert("Error fetching the chat");
        }
    };

    useEffect(() => {
        setLoggedUser(JSON.parse(localStorage.getItem("userInfo")));
        fetchChats();
        fetchAllUsers();
    }, [fetchAgain]);

    useEffect(() => {
        const socket = io(API_URL);
        if (user) socket.emit("setup", user);

        socket.on("user_online", (userId) => {
            setAllUsers((prev) => prev.map((u) => u._id === userId ? { ...u, isOnline: true } : u));
        });
        socket.on("user_offline", (userId) => {
            setAllUsers((prev) => prev.map((u) => u._id === userId ? { ...u, isOnline: false } : u));
        });
        return () => socket.disconnect();
    }, [user]);

    const getSender = (loggedUser, users) => {
        if (!users || users.length < 2) return "Unknown";
        return users[0]._id === loggedUser._id ? users[1].name : users[0].name;
    };

    const getSenderObj = (loggedUser, users) => {
        return users[0]._id === loggedUser._id ? users[1] : users[0];
    };

    // Group modal logic
    const handleGroupSearch = async (query) => {
        setGroupSearch(query);
        if (!query) { setGroupSearchResult([]); return; }
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get(`${API_URL}/api/user?search=${query}`, config);
            setGroupSearchResult(data.filter(u => !selectedMembers.find(m => m._id === u._id)));
        } catch {
            alert("Failed to search users");
        }
    };

    const addMember = (u) => {
        if (selectedMembers.find(m => m._id === u._id)) return;
        setSelectedMembers([...selectedMembers, u]);
        setGroupSearch("");
        setGroupSearchResult([]);
    };

    const removeMember = (userId) => {
        setSelectedMembers(selectedMembers.filter(m => m._id !== userId));
    };

    const createGroup = async () => {
        if (!groupName.trim()) { alert("Please enter a group name"); return; }
        if (selectedMembers.length < 2) { alert("Please add at least 2 members"); return; }
        try {
            setCreating(true);
            const config = {
                headers: {
                    "Content-type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.post(`${API_URL}/api/chat/group`, {
                name: groupName,
                users: JSON.stringify(selectedMembers.map(m => m._id)),
            }, config);
            setChats([data, ...chats]);
            setSelectedChat(data);
            setShowGroupModal(false);
            setGroupName("");
            setSelectedMembers([]);
            setCreating(false);
        } catch (error) {
            alert(error.response?.data?.message || "Failed to create group");
            setCreating(false);
        }
    };

    const closeGroupModal = () => {
        setShowGroupModal(false);
        setGroupName("");
        setGroupSearch("");
        setGroupSearchResult([]);
        setSelectedMembers([]);
    };

    return (
        <div className="chat-list">
            <div className="chat-list-header">
                <h2>{tab === "chats" ? "My Chats" : "Add New Chat"}</h2>
                <div className="header-actions">
                    <button
                        className={`action-btn ${tab === "users" ? "active" : ""}`}
                        onClick={() => setTab(tab === "chats" ? "users" : "chats")}
                        title={tab === "chats" ? "Search Users" : "Back to Chats"}
                    >
                        {tab === "chats" ? "＋" : "✕"}
                    </button>
                    <button className="new-group-btn" onClick={() => setShowGroupModal(true)}>
                        New Group
                    </button>
                </div>
            </div>

            <div className="chats">
                {tab === "chats" ? (
                    chats ? (
                        chats.map((chat) => (
                            <div
                                onClick={() => setSelectedChat(chat)}
                                className={`chat-item ${selectedChat === chat ? "active" : ""}`}
                                key={chat._id}
                            >
                                <img
                                    src={!chat.isGroupChat ? getSenderObj(loggedUser, chat.users).avatar : "https://cdn-icons-png.flaticon.com/512/166/166258.png"}
                                    className="avatar"
                                    alt="avatar"
                                />
                                <div className="chat-info">
                                    <div className="chat-title">
                                        <span>
                                            {!chat.isGroupChat ? getSender(loggedUser, chat.users) : chat.chatName}
                                        </span>
                                        {!chat.isGroupChat && getSenderObj(loggedUser, chat.users)?.isOnline && (
                                            <div className="online-indicator" />
                                        )}
                                    </div>
                                    {chat.latestMessage && (
                                        <div className="latest-message">
                                            <b>{chat.latestMessage.sender.name}: </b>
                                            {chat.latestMessage.content
                                                ? (chat.latestMessage.content.length > 45
                                                    ? chat.latestMessage.content.substring(0, 45) + "…"
                                                    : chat.latestMessage.content)
                                                : "📎 Attachment"}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="loader" style={{ marginTop: "2rem" }} />
                    )
                ) : (
                    allUsers.map((u) => (
                        <div key={u._id} className="chat-item" onClick={() => accessChat(u._id)}>
                            <img src={u.avatar} className="avatar" alt={u.name} />
                            <div className="chat-info">
                                <div className="chat-title">
                                    <span>{u.name}</span>
                                    {u.isOnline && <div className="online-indicator" />}
                                </div>
                                <div className="latest-message">{u.email}</div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* New Group Modal */}
            {showGroupModal && (
                <div className="group-modal-overlay" onClick={closeGroupModal}>
                    <div className="group-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="group-modal-header">
                            <h2>Create Group Chat</h2>
                            <button
                                className="close-button"
                                onClick={closeGroupModal}
                                style={{ fontSize: "1.2rem" }}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="group-modal-body">
                            <input
                                placeholder="Group name..."
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                            />
                            <input
                                placeholder="Search users to add..."
                                value={groupSearch}
                                onChange={(e) => handleGroupSearch(e.target.value)}
                            />
                            {/* Selected member tags */}
                            {selectedMembers.length > 0 && (
                                <div className="group-modal-members">
                                    {selectedMembers.map((m) => (
                                        <div key={m._id} className="group-member-tag">
                                            <img src={m.avatar} alt={m.name} />
                                            <span>{m.name}</span>
                                            <button onClick={() => removeMember(m._id)}>✕</button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {/* Search results */}
                            {groupSearchResult.length > 0 && (
                                <div className="group-user-results">
                                    {groupSearchResult.map((u) => (
                                        <div
                                            key={u._id}
                                            className="chat-item"
                                            style={{ padding: "0.6rem 0.8rem", borderRadius: "12px" }}
                                            onClick={() => addMember(u)}
                                        >
                                            <img src={u.avatar} className="avatar" alt={u.name} style={{ width: 36, height: 36 }} />
                                            <div className="chat-info">
                                                <div className="chat-title" style={{ fontSize: "0.95rem" }}>{u.name}</div>
                                                <div className="latest-message">{u.email}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="group-modal-footer">
                            <button className="cancel-btn" onClick={closeGroupModal}>Cancel</button>
                            <button className="create-btn" onClick={createGroup} disabled={creating}>
                                {creating ? "Creating..." : "Create Group"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatList;
