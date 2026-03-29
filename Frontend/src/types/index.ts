import type { Socket } from "socket.io-client";

export interface User {
  _id: string;
  fullName: string;
  email?: string;
  profilePic?: string;
  avt?: string;
  userName?: string;
  userId?: string;
  createdAt?: string;
  friends?: string[];
  friendRequests?: string[] | User[];
}

export interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text?: string;
  image?: string;
  createdAt: string;
}

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  userName?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthStoreState {
  authUser: User | null;
  isSigningUp: boolean;
  isLoggingIn: boolean;
  isUpdatingProfile: boolean;
  isCheckingAuth: boolean;
  onlineUsers: string[];
  socket: Socket | null;
  friendRequests: User[];
  isSearchingUsers: boolean;
  searchResults: User[];
  checkAuth: () => Promise<void>;
  signup: (data: SignupPayload) => Promise<void>;
  login: (data: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: FormData) => Promise<void>;
  connectSocket: () => void;
  disconnectSocket: () => void;
  searchUsers: (userName: string) => Promise<void>;
  sendFriendRequest: (friendId: string) => Promise<void>;
  acceptFriendRequest: (friendId: string) => Promise<void>;
  rejectFriendRequest: (friendId: string) => Promise<void>;
  getFriendRequests: () => Promise<void>;
  unfriend: (friendId: string) => Promise<void>;
}

export interface ChatStoreState {
  messages: Message[];
  users: User[];
  selectedUser: User | null;
  isUsersLoading: boolean;
  isMessagesLoading: boolean;
  getUsers: () => Promise<void>;
  getMessages: (userId: string) => Promise<void>;
  sendMessage: (payload: { text?: string; image?: File | null }) => Promise<void>;
  subscribeToMessages: () => void;
  unsubscribeFromMessages: () => void;
  setSelectedUser: (user: User | null) => void;
}
