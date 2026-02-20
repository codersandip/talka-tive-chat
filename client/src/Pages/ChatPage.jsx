import { useState } from "react";
import ChatBox from "../components/Chat/ChatBox";
import ChatList from "../components/Chat/ChatList";
import SideDrawer from "../components/Chat/SideDrawer";
import { ChatState } from "../Context/ChatProvider";

const ChatPage = () => {
    const [fetchAgain, setFetchAgain] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const { user } = ChatState();

    return (
        <div className="chat-page">
            {user && <SideDrawer />}
            <div className="chat-container">
                {user && (
                    <div className={`chat-list ${isCollapsed ? "collapsed" : ""}`}>
                        <ChatList fetchAgain={fetchAgain} />
                    </div>
                )}
                {user && (
                    <ChatBox
                        fetchAgain={fetchAgain}
                        setFetchAgain={setFetchAgain}
                        isCollapsed={isCollapsed}
                        setIsCollapsed={setIsCollapsed}
                    />
                )}
            </div>
        </div>
    );
};

export default ChatPage;
