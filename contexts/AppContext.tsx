import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { Platform } from "react-native";
import { User } from "@/types";
import type {
  BillDTO,
  CreateBillDTO,
  UpdateBillDTO,
  EventDTO,
  EventMemberDTO,
  CreateEventDTO,
} from "@/types/api";
import authService from "@/services/auth";
import eventsService from "@/services/events";
import billsService from "@/services/bills";
import usersService from "@/services/users";

// Type aliases for backward compatibility
type EventResponse = EventDTO;
type EventMemberResponse = EventMemberDTO;
type BillResponse = BillDTO;
type CreateEventData = CreateEventDTO;
type CreateBillData = CreateBillDTO;
type UpdateBillData = UpdateBillDTO;

interface AppContextType {
  // Auth
  currentUser: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    displayName: string,
    phoneNumber?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;

  // Events
  events: EventResponse[];
  loadingEvents: boolean;
  fetchEvents: () => Promise<void>;
  uploadEventImage: (imageUri: string) => Promise<string>;
  createEvent: (data: CreateEventData) => Promise<EventResponse>;
  getEventById: (eventId: string) => Promise<EventResponse>;
  updateEvent: (
    eventId: string,
    data: Partial<CreateEventData>
  ) => Promise<EventResponse>;
  deleteEvent: (eventId: string) => Promise<void>;

  // Members
  getEventMembers: (eventId: string) => Promise<EventMemberResponse[]>;
  addEventMember: (
    eventId: string,
    userId: string
  ) => Promise<EventMemberResponse>;

  // Bills
  bills: BillDTO[];
  loadingBills: boolean;
  fetchBills: () => Promise<void>;
  uploadBillImage: (imageUri: string) => Promise<string>;
  createBill: (data: CreateBillData) => Promise<BillDTO>;
  updateBill: (billId: string, data: UpdateBillData) => Promise<BillDTO>;
  deleteBill: (billId: string) => Promise<void>;
  cancelBill: (billId: string) => Promise<BillDTO>;
  markBillAsPaid: (billId: string) => Promise<void>;

  // Users
  searchUsers: (query: string) => Promise<User[]>;
  allUsers: User[];
  fetchAllUsers: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Events State
  const [events, setEvents] = useState<EventDTO[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Bills State
  const [bills, setBills] = useState<BillDTO[]>([]);
  const [loadingBills, setLoadingBills] = useState(false);

  // Users State
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      try {
        const isAuth = await authService.isAuthenticated();
        if (isAuth) {
          const user = await authService.getCurrentUser();
          setCurrentUser(user);
        }
      } catch (error) {
        console.error("Init auth error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  // CRITICAL FIX: Listen for auth expiration event
  useEffect(() => {
    const handleAuthExpired = () => {
      console.log("Auth token expired, logging out...");
      setCurrentUser(null);
      setEvents([]);
      setBills([]);
      setAllUsers([]);
      // Navigation will be handled by _layout.tsx based on auth state
    };

    // Only add event listener on web platform
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
    ) {
      window.addEventListener("auth-expired", handleAuthExpired);
      return () => {
        if (typeof window.removeEventListener === "function") {
          window.removeEventListener("auth-expired", handleAuthExpired);
        }
      };
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const user = await authService.login({ email, password });
      setCurrentUser(user);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      phoneNumber?: string
    ) => {
      try {
        setIsLoading(true);
        const user = await authService.register({
          email,
          password,
          displayName,
          phoneNumber,
        });
        setCurrentUser(user);
      } catch (error) {
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      setIsLoading(true);
      await authService.logout();
      setCurrentUser(null);
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      // Fetch fresh user data from backend and update AsyncStorage
      const user = await authService.fetchCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error("Refresh user error:", error);
    }
  }, []);

  // ==================== EVENTS ====================

  const fetchEvents = useCallback(async () => {
    try {
      setLoadingEvents(true);
      const fetchedEvents = await eventsService.getEvents();
      setEvents(fetchedEvents);
    } catch (error) {
      console.error("Fetch events error:", error);
      throw error;
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const uploadEventImage = useCallback(
    async (imageUri: string): Promise<string> => {
      try {
        const imageUrl = await eventsService.uploadEventImage(imageUri);
        return imageUrl;
      } catch (error) {
        console.error("Upload event image error:", error);
        throw error;
      }
    },
    []
  );

  const createEvent = useCallback(
    async (data: CreateEventData): Promise<EventResponse> => {
      try {
        setLoadingEvents(true);
        const newEvent = await eventsService.createEvent(data);
        setEvents((prev) => [newEvent, ...prev]);
        return newEvent;
      } catch (error) {
        console.error("Create event error:", error);
        throw error;
      } finally {
        setLoadingEvents(false);
      }
    },
    []
  );

  const getEventById = useCallback(
    async (eventId: string): Promise<EventResponse> => {
      try {
        return await eventsService.getEventById(eventId);
      } catch (error) {
        console.error("Get event error:", error);
        throw error;
      }
    },
    []
  );

  const updateEvent = useCallback(
    async (
      eventId: string,
      data: Partial<CreateEventData>
    ): Promise<EventResponse> => {
      try {
        const updatedEvent = await eventsService.updateEvent(eventId, data);
        setEvents((prev) =>
          prev.map((e) => (e.id === eventId ? updatedEvent : e))
        );
        return updatedEvent;
      } catch (error) {
        console.error("Update event error:", error);
        throw error;
      }
    },
    []
  );

  const deleteEvent = useCallback(async (eventId: string): Promise<void> => {
    try {
      await eventsService.deleteEvent(eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch (error) {
      console.error("Delete event error:", error);
      throw error;
    }
  }, []);

  // ==================== MEMBERS ====================

  const getEventMembers = useCallback(
    async (eventId: string): Promise<EventMemberResponse[]> => {
      try {
        return await eventsService.getEventMembers(eventId);
      } catch (error) {
        console.error("Get members error:", error);
        throw error;
      }
    },
    []
  );

  const addEventMember = useCallback(
    async (eventId: string, userId: string): Promise<EventMemberResponse> => {
      try {
        const member = await eventsService.addMember(eventId, userId);
        // Refresh event to update member count
        const updatedEvent = await eventsService.getEventById(eventId);
        setEvents((prev) =>
          prev.map((e) => (e.id === eventId ? updatedEvent : e))
        );
        return member;
      } catch (error) {
        console.error("Add member error:", error);
        throw error;
      }
    },
    []
  );

  // ==================== BILLS ====================

  const fetchBills = useCallback(async () => {
    try {
      setLoadingBills(true);
      const fetchedBills = await billsService.getBills();
      setBills(fetchedBills);
    } catch (error) {
      console.error("Fetch bills error:", error);
      throw error;
    } finally {
      setLoadingBills(false);
    }
  }, []);

  const uploadBillImage = useCallback(
    async (imageUri: string): Promise<string> => {
      try {
        const imageUrl = await billsService.uploadBillImage(imageUri);
        return imageUrl;
      } catch (error) {
        console.error("Upload image error:", error);
        throw error;
      }
    },
    []
  );

  const createBill = useCallback(
    async (data: CreateBillData): Promise<BillResponse> => {
      try {
        setLoadingBills(true);
        const newBill = await billsService.createBill(data);
        setBills((prev) => [newBill, ...prev]);
        return newBill;
      } catch (error) {
        console.error("Create bill error:", error);
        throw error;
      } finally {
        setLoadingBills(false);
      }
    },
    []
  );

  const updateBill = useCallback(
    async (billId: string, data: UpdateBillData): Promise<BillDTO> => {
      try {
        setLoadingBills(true);
        const updatedBill = await billsService.updateBill(billId, data);
        setBills((prev) =>
          prev.map((b) => (b.id === billId ? updatedBill : b))
        );
        return updatedBill;
      } catch (error) {
        console.error("Update bill error:", error);
        throw error;
      } finally {
        setLoadingBills(false);
      }
    },
    []
  );

  const deleteBill = useCallback(async (billId: string) => {
    try {
      setLoadingBills(true);
      await billsService.deleteBill(billId);
      setBills((prev) => prev.filter((b) => b.id !== billId));
    } catch (error) {
      console.error("Delete bill error:", error);
      throw error;
    } finally {
      setLoadingBills(false);
    }
  }, []);

  const cancelBill = useCallback(
    async (billId: string): Promise<BillResponse> => {
      try {
        setLoadingBills(true);
        const updatedBill = await billsService.cancelBill(billId);
        setBills((prev) =>
          prev.map((b) => (b.id === billId ? updatedBill : b))
        );
        return updatedBill;
      } catch (error) {
        console.error("Cancel bill error:", error);
        throw error;
      } finally {
        setLoadingBills(false);
      }
    },
    []
  );

  const markBillAsPaid = useCallback(async (billId: string) => {
    try {
      const updatedBill = await billsService.markAsPaid(billId);
      setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    } catch (error) {
      console.error("Mark paid error:", error);
      throw error;
    }
  }, []);

  // ==================== USERS ====================

  const searchUsers = useCallback(async (query: string): Promise<User[]> => {
    try {
      return await usersService.searchUsers(query);
    } catch (error) {
      console.error("Search users error:", error);
      throw error;
    }
  }, []);

  const fetchAllUsers = useCallback(async () => {
    try {
      const users = await usersService.getAllUsers();
      setAllUsers(users);
    } catch (error) {
      console.error("Fetch all users error:", error);
      throw error;
    }
  }, []);

  // Load initial data after authentication
  useEffect(() => {
    if (currentUser) {
      fetchEvents();
      fetchBills();
      fetchAllUsers();
    }
  }, [currentUser, fetchEvents, fetchBills, fetchAllUsers]);

  return (
    <AppContext.Provider
      value={{
        // Auth
        currentUser,
        isLoading,
        isAuthenticated: !!currentUser,
        login,
        register,
        logout,
        refreshUser,
        // Events
        events,
        loadingEvents,
        fetchEvents,
        uploadEventImage,
        createEvent,
        getEventById,
        updateEvent,
        deleteEvent,
        // Members
        getEventMembers,
        addEventMember,
        // Bills
        bills,
        loadingBills,
        fetchBills,
        uploadBillImage,
        createBill,
        updateBill,
        deleteBill,
        cancelBill,
        markBillAsPaid,
        // Users
        searchUsers,
        allUsers,
        fetchAllUsers,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
