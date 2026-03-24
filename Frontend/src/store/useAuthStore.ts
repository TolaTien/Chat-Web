import { create } from "zustand";
import { io, type Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import type { AuthStoreState, LoginPayload, SignupPayload, User } from "../types";

const BASE_URL = import.meta.env.MODE === "development" ? "http://localhost:3000" : "/";

const getErrorMessage = (error: unknown) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message;

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get<User>("/check");
      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("checkAuth error:", error);
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data: SignupPayload) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post<{ newUser: User }>("/register", data);
      set({ authUser: res.data.newUser });
      toast.success("Account created successfully");
      get().connectSocket();
    } catch (error) {
      console.log(error);
      toast.error(getErrorMessage(error) || "Signup failed");
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data: LoginPayload) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post<{ data: { user: User } }>("/login", data);
      set({ authUser: res.data.data.user });
      toast.success("Logged in successfully");
      get().connectSocket();
    } catch (error) {
      console.log(error);
      toast.error(getErrorMessage(error) || "Login failed");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/logout");
      get().disconnectSocket();
      set({ authUser: null });
      toast.success("Logged out successfully");
    } catch (error) {
      console.log(error);
      toast.error(getErrorMessage(error) || "Logout failed");
    }
  },

  updateProfile: async (data: FormData) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put<{ data: User }>("/upload", data);
      set({ authUser: res.data.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("updateProfile error:", error);
      toast.error(getErrorMessage(error) || (error as Error).message);
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  connectSocket: () => {
    const { authUser, socket } = get();
    if (!authUser || socket?.connected) return;

    const newSocket: Socket = io(BASE_URL, {
      query: {
        userId: authUser._id || authUser.userId || authUser.userName,
      },
      withCredentials: true,
    });

    newSocket.connect();
    set({ socket: newSocket });

    newSocket.on("getOnlineUsers", (userIds: string[]) => {
      set({ onlineUsers: userIds });
    });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket?.connected) {
      socket.disconnect();
      set({ socket: null });
    }
  },
}));
