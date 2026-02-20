import SingleChat from "./SingleChat";
import { ChatState } from "../../Context/ChatProvider";

const ChatBox = ({ fetchAgain, setFetchAgain, isCollapsed, setIsCollapsed }) => {
    const { selectedChat } = ChatState();

    return (
        <div className="chat-box">
            <SingleChat
                fetchAgain={fetchAgain}
                setFetchAgain={setFetchAgain}
                isCollapsed={isCollapsed}
                setIsCollapsed={setIsCollapsed}
            />
        </div>
    );
};

export default ChatBox;
