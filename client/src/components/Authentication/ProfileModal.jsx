import React, { useState } from "react";
import axios from "axios";
import { ChatState } from "../../Context/ChatProvider";
import { useNavigate } from "react-router-dom";
import API_URL from "../../config/api";

const ProfileModal = ({ isOpen, onClose }) => {
    const { user, setUser } = ChatState();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const logoutHandler = () => {
        localStorage.removeItem("userInfo");
        setUser(null);
        navigate("/");
        onClose();
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("avatar", file);

        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                },
            };
            const { data } = await axios.put(`${API_URL}/api/user/profile`, formData, config);

            const updatedUser = { ...user, avatar: data.avatar };
            localStorage.setItem("userInfo", JSON.stringify(updatedUser));
            setUser(updatedUser);
            setLoading(false);
        } catch (error) {
            alert("Failed to upload image");
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content profile-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Your Profile</h2>
                    <button className="close-button" onClick={onClose}>✕</button>
                </div>

                <div className="profile-body">
                    <div className="profile-pic-container">
                        <img
                            src={user.avatar}
                            alt={user.name}
                            className="profile-pic-large"
                        />
                        <label className="upload-overlay">
                            📷
                            <input
                                type="file"
                                hidden
                                accept="image/*"
                                onChange={handleImageUpload}
                            />
                        </label>
                    </div>
                    <div className="profile-info">
                        <h3>{user.name}</h3>
                        <p>{user.email}</p>
                    </div>

                    {loading && <p className="loading-text">Updating profile...</p>}

                    <button className="logout-btn-large" onClick={logoutHandler}>
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProfileModal;
