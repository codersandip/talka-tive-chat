const express = require("express");
const { protect } = require("../middleware/auth");
const Message = require("../models/Message");
const User = require("../models/User");
const Chat = require("../models/Chat");
const upload = require("../middleware/upload");

const router = express.Router();

// Add/Update Reaction
router.post("/reaction", protect, async (req, res) => {
  const { messageId, emoji } = req.body;

  try {
    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    // Check if user already reacted with THIS emoji
    const existingReactionIndex = message.reactions.findIndex(
      (r) => r.user.toString() === req.user._id.toString() && r.emoji === emoji
    );

    if (existingReactionIndex !== -1) {
      // Remove reaction if same emoji is clicked twice
      message.reactions.splice(existingReactionIndex, 1);
    } else {
      // One reaction per user: check if user has ANY reaction and update it, else add new
      const userReactionIndex = message.reactions.findIndex(
        (r) => r.user.toString() === req.user._id.toString()
      );
      if (userReactionIndex !== -1) {
        message.reactions[userReactionIndex].emoji = emoji;
      } else {
        message.reactions.push({ emoji, user: req.user._id });
      }
    }

    await message.save();
    
    const updatedMessage = await Message.findById(messageId)
      .populate("sender", "name avatar")
      .populate("chat")
      .populate("reactions.user", "name avatar");

    res.json(updatedMessage);
  } catch (error) {
    console.error("Reaction error:", error);
    res.status(400).json({ message: error.message });
  }
});

// Send Message
router.post("/", protect, (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      console.error("Multer error:", err);
      return res.status(400).json({ message: err.message });
    }
    next();
  });
}, async (req, res) => {
  const { content, chatId } = req.body;

  if (!chatId || (!content && !req.file)) {
    console.log("Validation failed:", { 
      chatId, 
      content, 
      hasFile: !!req.file,
      body: req.body 
    });
    return res.status(400).json({ message: "Please provide either content or a file" });
  }

  var newMessage = {
    sender: req.user._id,
    content: content || "",
    chat: chatId,
  };

  if (req.file) {
    newMessage.fileUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    if (req.file.mimetype.startsWith("image/")) {
      newMessage.fileType = "image";
    } else if (req.file.mimetype.startsWith("video/")) {
      newMessage.fileType = "video";
    } else if (req.file.mimetype.startsWith("audio/")) {
      newMessage.fileType = "audio";
    } else {
      newMessage.fileType = "file";
    }
  }

  try {
    var message = await Message.create(newMessage);

    message = await message.populate("sender", "name avatar");
    message = await message.populate("chat");
    message = await User.populate(message, {
      path: "chat.users",
      select: "name avatar email",
    });

    await Chat.findByIdAndUpdate(chatId, { latestMessage: message });

    res.json(message);
  } catch (error) {
    console.error("Database error:", error);
    res.status(400).json({ message: error.message });
  }
});

// Fetch all messages for a chat
router.get("/:chatId", protect, async (req, res) => {
  try {
    const messages = await Message.find({ chat: req.params.chatId })
      .populate("sender", "name avatar email")
      .populate("chat");
    res.json(messages);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Mark messages as read
router.put("/:chatId/read", protect, async (req, res) => {
  try {
    await Message.updateMany(
      { chat: req.params.chatId, sender: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    res.json({ message: "Messages marked as read" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
