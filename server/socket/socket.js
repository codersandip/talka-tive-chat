const User = require('../models/User');

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log("Connected to socket.io");

    socket.on("setup", (userData) => {
      socket.join(userData._id);
      socket.userId = userData._id; // Store for disconnect
      User.findByIdAndUpdate(userData._id, { isOnline: true }).exec();
      socket.broadcast.emit("user_online", userData._id);
      socket.emit("connected");
    });

    socket.on("join chat", (room) => {
      socket.join(room);
      console.log("User Joined Room: " + room);
    });

    socket.on("typing", (room) => socket.in(room).emit("typing", room));
    socket.on("stop typing", (room) => socket.in(room).emit("stop typing", room));

    socket.on("new message", (newMessageRecieved) => {
      var chat = newMessageRecieved.chat;
      if (!chat.users) return;

      chat.users.forEach((user) => {
        if (user._id == newMessageRecieved.sender._id) return;
        socket.in(user._id).emit("message recieved", newMessageRecieved);
      });
    });

    socket.on("read_message", (data) => {
      const { chatId, userId, messageId } = data;
      socket.in(chatId).emit("message_read_update", { chatId, userId, messageId });
    });

    socket.on("message_reaction", (data) => {
      const { chatId, messageId, reactions } = data;
      socket.in(chatId).emit("reaction_update", { messageId, reactions });
    });

    socket.on("disconnect", () => {
      if (socket.userId) {
        User.findByIdAndUpdate(socket.userId, { 
          isOnline: false, 
          lastSeen: new Date() 
        }).exec();
        socket.broadcast.emit("user_offline", socket.userId);
      }
    });

    socket.off("setup", () => {
      console.log("USER DISCONNECTED");
      socket.leave(userData._id);
    });
  });
};
