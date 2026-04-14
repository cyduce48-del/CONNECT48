import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type EventType = '온라인' | '오프라인' | '이벤트' | '콘서트' | '극장 공연';
export type SenderType = 'me' | 'member' | 'staff' | 'inner';

export interface Member {
  id: string;
  name: string;
  names?: {
    KR: string;
    JP: string;
    EN: string;
  };
  group: string;
  team: string;
  generation: string;
  ddayDate: string;
  birthdate?: string;
  imageUrl?: string;
  ddayLabel?: string;
  ddayFormat?: 'days' | 'date';
}

export interface ChatMessage {
  id: string;
  sender: SenderType;
  text: string;
  timestamp: number;
  imageUrl?: string;
}

export interface LogEntry {
  id: string;
  memberIds?: string[]; // Changed from memberId to memberIds
  date: string;
  eventType: EventType;
  content: string;
  imageUrl?: string;
  createdAt: number;
  
  // New fields for specific categories
  eventName?: string;
  location?: string;
  ticketInfo?: string;
  sessionInfo?: string;
  memberNickname?: string;
  memberColor?: string;
  chatMessages?: ChatMessage[];
  ddayDate?: string;
  ddayLabel?: string;
}

export type Language = 'KR' | 'JP' | 'EN';

export interface UserProfile {
  name: string;
  bio: string;
  imageUrl?: string;
  language: Language;
  isOnboarded: boolean;
  selectedGroup?: string;
  ddayLabel?: string;
  ddayFormat?: 'days' | 'date';
  isAdmin?: boolean;
}

export interface CustomMember {
  group: string;
  team: string;
  generation: string;
  name: string;
  names?: {
    KR: string;
    JP: string;
    EN: string;
  };
  birthdate?: string;
}

interface AppState {
  userProfile: UserProfile;
  members: Member[];
  logs: LogEntry[];
  customMembers: CustomMember[];
  draftLog: Partial<LogEntry> | null;
  toast: { message: string; visible: boolean } | null;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  setLanguage: (lang: Language) => void;
  logout: () => void;
  addMember: (member: Omit<Member, 'id'>) => void;
  updateMember: (id: string, member: Partial<Member>) => void;
  deleteMember: (id: string) => void;
  addLog: (log: Omit<LogEntry, 'id' | 'createdAt'>) => string;
  updateLog: (id: string, log: Partial<LogEntry>) => void;
  deleteLog: (id: string) => void;
  addChatMessage: (logId: string, message: Omit<ChatMessage, 'id'>) => void;
  updateChatMessage: (logId: string, messageId: string, data: Partial<ChatMessage>) => void;
  deleteChatMessage: (logId: string, messageId: string) => void;
  addCustomMember: (member: CustomMember) => void;
  deleteCustomMember: (index: number) => void;
  setDraftLog: (log: Partial<LogEntry> | null) => void;
  showToast: (message: string) => void;
  hideToast: () => void;
}

// Initial mock data for preview
const initialMembers: Member[] = [
  {
    id: '1',
    name: '오카다 나나',
    group: 'AKB48',
    team: 'Team A',
    generation: '14기생',
    ddayDate: '1997-11-07',
  },
  {
    id: '2',
    name: '미야와키 사쿠라',
    group: 'HKT48',
    team: 'Team KIV',
    generation: '1기생',
    ddayDate: '1998-03-19',
  }
];

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      userProfile: {
        name: '',
        bio: '',
        language: 'KR',
        isOnboarded: false,
        selectedGroup: '',
      },
      members: [],
      logs: [],
      customMembers: [],
      draftLog: null,
      toast: null,
      
      updateUserProfile: (profile) => 
        set((state) => ({ userProfile: { ...state.userProfile, ...profile } })),

      setLanguage: (lang) =>
        set((state) => ({ userProfile: { ...state.userProfile, language: lang } })),

      logout: () => {
        localStorage.clear();
        window.location.reload();
      },
        
      addMember: (member) => 
        set((state) => ({ 
          members: [...state.members, { ...member, id: crypto.randomUUID() }] 
        })),
        
      updateMember: (id, updatedData) => 
        set((state) => ({
          members: state.members.map((m) => m.id === id ? { ...m, ...updatedData } : m)
        })),
        
      deleteMember: (id) => 
        set((state) => ({
          members: state.members.filter((m) => m.id !== id),
          logs: state.logs.filter((l) => !l.memberIds?.includes(id))
        })),
        
      addLog: (log) => {
        const newId = crypto.randomUUID();
        set((state) => ({
          logs: [{ ...log, id: newId, createdAt: Date.now(), chatMessages: [] }, ...state.logs]
        }));
        return newId;
      },
        
      updateLog: (id, updatedData) =>
        set((state) => ({
          logs: state.logs.map((l) => l.id === id ? { ...l, ...updatedData } : l)
        })),

      deleteLog: (id) => 
        set((state) => ({
          logs: state.logs.filter((l) => l.id !== id)
        })),

      addChatMessage: (logId, message) =>
        set((state) => ({
          logs: state.logs.map((l) => {
            if (l.id === logId) {
              const newMessage: ChatMessage = {
                timestamp: Date.now(),
                ...message,
                id: crypto.randomUUID(),
              };
              return { ...l, chatMessages: [...(l.chatMessages || []), newMessage] };
            }
            return l;
          })
        })),

      updateChatMessage: (logId, messageId, data) =>
        set((state) => ({
          logs: state.logs.map((l) => {
            if (l.id === logId) {
              return {
                ...l,
                chatMessages: l.chatMessages?.map(m => m.id === messageId ? { ...m, ...data } : m)
              };
            }
            return l;
          })
        })),

      deleteChatMessage: (logId, messageId) =>
        set((state) => ({
          logs: state.logs.map((l) => {
            if (l.id === logId) {
              return {
                ...l,
                chatMessages: l.chatMessages?.filter(m => m.id !== messageId)
              };
            }
            return l;
          })
        })),

      addCustomMember: (member) =>
        set((state) => ({
          customMembers: [...state.customMembers, {
            ...member,
            names: member.names || { KR: member.name, JP: member.name, EN: member.name }
          }]
        })),

      deleteCustomMember: (index) =>
        set((state) => ({
          customMembers: state.customMembers.filter((_, i) => i !== index)
        })),

      setDraftLog: (log) =>
        set(() => ({ draftLog: log })),

      showToast: (message) => {
        set(() => ({ toast: { message, visible: true } }));
        setTimeout(() => {
          set((state) => {
            if (state.toast?.message === message) {
              return { toast: { ...state.toast, visible: false } };
            }
            return state;
          });
          setTimeout(() => {
            set((state) => {
              if (state.toast?.message === message && !state.toast.visible) {
                return { toast: null };
              }
              return state;
            });
          }, 300);
        }, 2000);
      },

      hideToast: () => set(() => ({ toast: null }))
    }),
    {
      name: 'stagelog48-storage',
    }
  )
);
