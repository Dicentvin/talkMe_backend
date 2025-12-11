import User from "../models/User.js";
import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "talkme-app" });


export const syncUserCreations = inngest.createFunction(
  { id: "user.created.handler" }, // unique id for this function
  { event: "user/created" },      // event name you will send
  async ({ event, step }) => {
    const { id, email, full_name, image_url } = event.data;

    let username = email.split("@")[0];

    // Check if username exists
    const existing = await User.findOne({ username });

    if (existing) {
      username = username + Math.floor(Math.random() * 10000);
    }

    const userData = {
      _id: id,
      email,
      full_name,
      username,
      profile_picture: image_url || "",
    };

    await User.create(userData);

    return { message: "User created successfully", userId: id };
  }
);

export const syncUserUpdates = inngest.createFunction(
  { id: "user.updated.handler" },
  { event: "user/updated" },
  async ({ event, step }) => {
    const { id, email, full_name, image_url } = event.data;

    const updateData = {
      email,
      full_name,
      profile_picture: image_url || "",
    };

    await User.findByIdAndUpdate(id, updateData, { new: true });

    return { message: "User updated successfully", userId: id };
  }
);

export const syncUserDelete = inngest.createFunction(
  { id: "user.deleted.handler" },
  { event: "user/deleted" },
  async ({ event, step }) => {
    const { id } = event.data;

    await User.findByIdAndDelete(id);

    return { message: "User deleted successfully", userId: id };
  }
);

export const functions = [
  syncUserCreations,
  syncUserUpdates,
  syncUserDelete,
];
