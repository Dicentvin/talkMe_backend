import jwt from "jsonwebtoken";
import User from "../model/User.js";
import fs from "fs";
import imageKit from "../utils/imageKit.js";
import { inngest } from "../inngest/index.js";

// JWT TOKEN
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// REGISTER
export const register = async (req, res) => {
  try {
    const { userName, email, password } = req.body;

    const userExist = await User.findOne({ $or: [{ email }, { userName }] });
    if (userExist) {
      return res.status(400).json({
        success: false,
        error:
          userExist.email === email
            ? "Email already exists"
            : "Username already exists",
      });
    }

    const user = await User.create({
      userName,
      email,
      password,
    });

    // 🔥 INNGEST EVENT
    await inngest.send({
      name: "app/user.created",
      data: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        profileImg: user.profileImg || null,
      },
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      data: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        profileImage: user.profileImg || null,
        createdAt: user.createdAt,
      },
      token,
      message: "User successfully registered",
    });
  } catch (error) {
    console.error("Register error:", error.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res
        .status(400)
        .json({ success: false, error: "Email and password required" });

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user)
      return res.status(400).json({ success: false, error: "Invalid credentials" });

    const isMatch = await user.matchPassword(password);
    if (!isMatch)
      return res.status(400).json({ success: false, error: "Invalid credentials" });

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        profileImage: user.profileImg || null,
        createdAt: user.createdAt,
      },
      token,
      message: "Login successful",
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// GET LOGGED-IN USER
export const getUserData = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user)
      return res.status(404).json({ success: false, error: "User not found" });

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        profileImage: user.profileImg || null,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Get profile error:", error.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// GET ALL USERS
export const getAllUsersData = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// UPDATE PROFILE
export const updateUserData = async (req, res) => {
  try {
    const { userName, bio, full_name, location, email } = req.body;
    const user = await User.findById(req.user._id);

    if (!user)
      return res.status(404).json({ success: false, error: "User not found" });

    // username uniqueness
    if (userName && userName !== user.userName) {
      const exists = await User.findOne({ userName });
      if (exists) return res.status(400).json({ success: false, error: "Username already exists" });
      user.userName = userName;
    }

    if (email) user.email = email;
    if (bio) user.bio = bio;
    if (full_name) user.full_name = full_name;
    if (location) user.location = location;

    // handle images
    if (req.files?.profile?.[0]) {
      const file = req.files.profile[0];
      const buffer = fs.readFileSync(file.path);
      const uploaded = await imageKit.upload({
        file: buffer,
        fileName: file.originalname,
      });
      user.profileImg = uploaded.url;
    }

    await user.save();

    // 🔥 INNGEST EVENT
    await inngest.send({
      name: "app/user.updated",
      data: {
        id: user._id,
        email: user.email,
        userName: user.userName,
        profileImg: user.profileImg,
      },
    });

    res.status(200).json({
      success: true,
      data: user,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("Update profile error:", error.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// CHANGE PASSWORD
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({
        success: false,
        error: "Please provide current and new password",
      });

    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch)
      return res
        .status(400)
        .json({ success: false, error: "Current password is incorrect" });

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

// DISCOVERY SEARCH
export const discoveries = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { input } = req.body;

    const allUsers = await User.find({
      $or: [
        { userName: new RegExp(input, "i") },
        { email: new RegExp(input, "i") },
        { full_name: new RegExp(input, "i") },
        { location: new RegExp(input, "i") },
      ],
    });

    const filteredUsers = allUsers.filter((user) => user._id.toString() !== userId);

    res.json({ success: true, users: filteredUsers });
  } catch (error) {
    console.log(error);
    res.json({ success: false, error: error.message });
  }
};

// FOLLOW
export const follower = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    const user = await User.findById(userId);

    if (user.following.includes(id))
      return res.json({
        success: false,
        message: "You are already following this user",
      });

    user.following.push(id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.followers.push(userId);
    await toUser.save();

    res.json({ success: true, message: "Now you are following this user" });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};

// UNFOLLOW
export const unfollowerUser = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    const user = await User.findById(userId);
    user.following = user.following.filter((x) => x.toString() !== id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.followers = toUser.followers.filter((x) => x.toString() !== userId);
    await toUser.save();

    res.json({
      success: true,
      message: "You are no longer following this user",
    });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
};
