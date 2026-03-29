import { create } from "zustand";
import { io, type Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useChatStore } from "./useChatStore";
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
  friendRequests: [],
  isSearchingUsers: false,
  searchResults: [],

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

    newSocket.on("newFriendRequest", (sender: User) => {
      set({ friendRequests: [sender, ...get().friendRequests] });
      toast.success(`${sender.fullName} sent you a friend request!`);
    });

    newSocket.on("friendRequestAccepted", (friend: User) => {
      toast.success(`${friend.fullName} accepted your friend request!`);
      // Tải lại danh sách bạn bè
      get().checkAuth();
      useChatStore.getState().getUsers();
    });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket?.connected) {
      socket.disconnect();
      set({ socket: null });
    }
  },

  searchUsers: async (userName: string) => {
    set({ isSearchingUsers: true });
    try {
      const res = await axiosInstance.get<User[]>(`/search?userName=${userName}`);
      set({ searchResults: res.data });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Search failed");
    } finally {
      set({ isSearchingUsers: false });
    }
  },

  sendFriendRequest: async (friendId: string) => {
    try {
      await axiosInstance.post("/friend-request", { friendId });
      toast.success("Friend request sent");
      // Cập nhật lại kết quả tìm kiếm để ẩn nút gửi hoặc đổi trạng thái
      const { searchResults } = get();
      set({
        searchResults: searchResults.map((u) =>
          u._id === friendId
            ? { ...u, friendRequests: [...(u.friendRequests as string[] || []), get().authUser?._id || ""] }
            : u
        ),
      });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to send friend request");
    }
  },

  acceptFriendRequest: async (friendId: string) => {
    try {
      await axiosInstance.post("/accept-request", { friendId });
      toast.success("Friend request accepted");
      set({
        friendRequests: get().friendRequests.filter((req) => req._id !== friendId),
      });
      // Tải lại thông tin user để cập nhật danh sách bạn bè
      get().checkAuth();
      useChatStore.getState().getUsers();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to accept friend request");
    }
  },

  rejectFriendRequest: async (friendId: string) => {
    try {
      await axiosInstance.post("/reject-request", { friendId });
      toast.success("Friend request rejected");
      set({
        friendRequests: get().friendRequests.filter((req) => req._id !== friendId),
      });
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to reject friend request");
    }
  },

  getFriendRequests: async () => {
    try {
      const res = await axiosInstance.get<User[]>("/friend-requests");
      set({ friendRequests: res.data });
    } catch (error) {
      console.log("getFriendRequests error:", error);
    }
  },

  unfriend: async (friendId: string) => {
    try {
      await axiosInstance.post("/unfriend", { friendId });
      toast.success("Friend removed");
      get().checkAuth();
      useChatStore.getState().getUsers();
    } catch (error) {
      toast.error(getErrorMessage(error) || "Failed to remove friend");
    }
  },
}));
