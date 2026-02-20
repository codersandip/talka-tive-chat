import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './Pages/HomePage'
import ChatPage from './Pages/ChatPage'
import ChatProvider from './Context/ChatProvider'
import './App.css'

function App() {
    return (
        <Router>
            <ChatProvider>
                <div className="App">
                    <Routes>
                        <Route path="/" element={<HomePage />} exact />
                        <Route path="/chats" element={<ChatPage />} />
                    </Routes>
                </div>
            </ChatProvider>
        </Router>
    )
}

export default App
