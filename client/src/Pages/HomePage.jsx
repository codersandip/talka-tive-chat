import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Login from "../components/Authentication/Login";
import Signup from "../components/Authentication/Signup";
import { useState } from "react";

const HomePage = () => {
    const navigate = useNavigate();
    const [tab, setTab] = useState("login");

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem("userInfo"));
        if (user) navigate("/chats");
    }, [navigate]);

    return (
        <div className="home-page">
            <div className="container">
                <div className="header">
                    <h1>Talk-A-Tive</h1>
                </div>
                <div className="tabs">
                    <button
                        className={tab === "login" ? "active" : ""}
                        onClick={() => setTab("login")}
                    >
                        Login
                    </button>
                    <button
                        className={tab === "signup" ? "active" : ""}
                        onClick={() => setTab("signup")}
                    >
                        Sign Up
                    </button>
                </div>
                <div className="tab-content">
                    {tab === "login" ? <Login /> : <Signup />}
                </div>
            </div>
        </div>
    );
};

export default HomePage;
