import React, { useState } from "react";
import axios from "axios";
import { ChatState } from "../../Context/ChatProvider";
import { useNavigate } from "react-router-dom";
import ProfileModal from "../Authentication/ProfileModal";
import API_URL from "../../config/api";


const SideDrawer = () => {
    const [search, setSearch] = useState("");
    const [searchResult, setSearchResult] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingChat, setLoadingChat] = useState(false);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);


    const { user, setSelectedChat, chats, setChats, theme, setTheme } = ChatState();
    const navigate = useNavigate();

    const logoutHandler = () => {
        localStorage.removeItem("userInfo");
        navigate("/");
    };

    const toggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark");
    };

    const fetchAllUsers = async () => {
        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            const { data } = await axios.get(`${API_URL}/api/user`, config);

            setLoading(false);
            setSearchResult(data);
        } catch (error) {
            alert("Error Occurred! Failed to load users");
            setLoading(false);
        }
    };

    React.useEffect(() => {
        if (isDrawerOpen && !search) {
            fetchAllUsers();
        }
    }, [isDrawerOpen]);

    const handleSearch = async () => {
        if (!search) {
            alert("Please enter something in search");
            return;
        }

        try {
            setLoading(true);

            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };

            const { data } = await axios.get(`${API_URL}/api/user?search=${search}`, config);

            setLoading(false);
            setSearchResult(data);
        } catch (error) {
            alert("Error Occurred! Failed to load search results");
            setLoading(false);
        }
    };

    const accessChat = async (userId) => {
        try {
            setLoadingChat(true);
            const config = {
                headers: {
                    "Content-type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.post(`${API_URL}/api/chat`, { userId }, config);

            if (!chats.find((c) => c._id === data._id)) setChats([data, ...chats]);
            setSelectedChat(data);
            setLoadingChat(false);
            setIsDrawerOpen(false);
        } catch (error) {
            alert("Error fetching the chat");
            setLoadingChat(false);
        }
    };

    return (
        <>
            <div className="navbar">
                <button className="search-btn" onClick={() => setIsDrawerOpen(true)}>
                    <span className="search-icon">🔍</span> Search User
                </button>
                <h1>Talk-A-Tive</h1>
                <div className="user-menu">
                    <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
                        {theme === "dark" ? "☀️" : "🌙"}
                    </button>
                    <img
                        src={user.avatar}
                        alt={user.name}
                        className="navbar-avatar"
                        onClick={() => setIsProfileOpen(true)}
                    />
                </div>
            </div>

            <ProfileModal
                isOpen={isProfileOpen}
                onClose={() => setIsProfileOpen(false)}
            />

            {isDrawerOpen && (
                <div className="drawer-overlay">
                    <div className="drawer">
                        <div className="drawer-header">
                            <h2>Search Users</h2>
                            <button onClick={() => setIsDrawerOpen(false)}>X</button>
                        </div>
                        <div className="drawer-body">
                            <div className="search-box">
                                <input
                                    placeholder="Search by name or email"
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        if (!e.target.value) fetchAllUsers();
                                    }}
                                />
                                <button onClick={handleSearch}>Go</button>
                            </div>
                            {loading ? (
                                <div>Loading...</div>
                            ) : (
                                searchResult?.map((u) => (
                                    <div key={u._id} className="chat-item" onClick={() => accessChat(u._id)}>
                                        <img src={u.avatar} className="avatar" alt={u.name} />
                                        <div className="chat-info">
                                            <div className="chat-title">{u.name}</div>
                                            <div style={{ fontSize: "12px", color: "#888" }}>{u.email}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                            {loadingChat && <div>Loading chat...</div>}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default SideDrawer;
