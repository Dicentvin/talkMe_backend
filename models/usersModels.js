import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },

    email: { type: String, required: true },
    full_name: { type: String, required: true },

    username: { type: String, required: true }, // FIXED
    bio: { type: String, default: "here I am using talkMe" },

    profile_picture: { type: String, default: "" }, // FIX OR ALIGN WITH YOUR CODE
    cover_photo: { type: String, default: "" },

    location: { type: String, default: "" },

    followers: [{ type: String, ref: "User" }], // FIXED
    following: [{ type: String, ref: "User" }], // FIXED
    connections: [{ type: String, ref: "User" }], // FIXED
  },
  { timestamps: true, minimize: false }
);

const User = mongoose.model("User", userSchema);
export default User;
