import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';
import { useStore, SenderType, ChatMessage } from '../store';
import { format } from 'date-fns';
import { ArrowLeft, Send, ImagePlus, Mic2, User, Trash2, X, Save, Music, Ticket, Star, Laptop, HandHeart, Edit2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { cn, getMemberName, getTranslatedEventType } from '../lib/utils';
import { TRANSLATIONS } from '../components/LanguageSelector';

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const logs = useStore(state => state.logs);
  const members = useStore(state => state.members);
  const userProfile = useStore(state => state.userProfile);
  const addChatMessage = useStore(state => state.addChatMessage);
  const updateChatMessage = useStore(state => state.updateChatMessage);
  const deleteChatMessage = useStore(state => state.deleteChatMessage);
  const deleteLog = useStore(state => state.deleteLog);
  const t = TRANSLATIONS[userProfile.language];
  
  const log = React.useMemo(() => logs.find(l => l.id === id), [logs, id]);
  const logMembers = React.useMemo(() => log?.memberIds?.map(mId => members.find(m => m.id === mId)).filter(Boolean) || [], [log, members]);
  const isConcertOrTheater = log ? ['콘서트', '극장 공연', '이벤트'].includes(log.eventType) : false;
  const Icon = log ? (log.eventType === '콘서트' ? Music : log.eventType === '극장 공연' ? Ticket : log.eventType === '이벤트' ? Star : log.eventType === '온라인' ? Laptop : HandHeart) : User;
  
  const [message, setMessage] = useState('');
  const [currentSender, setCurrentSender] = useState<SenderType>('me');
  const [chatImageUrl, setChatImageUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isEditingContent, setIsEditingContent] = useState(false);
  const [editContentText, setEditContentText] = useState(log?.content || '');
  const [editContentImageUrl, setEditContentImageUrl] = useState(log?.imageUrl || '');
  
  // Edit Message State
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [editMessageText, setEditMessageText] = useState('');
  
  // Delete Log State
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount or when openInput param is present
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('openInput') === 'true' || isConcertOrTheater) {
      // Small delay to ensure ScrollToTop has finished and layout is stable
      const timer = setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [location.search, isConcertOrTheater]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [log?.chatMessages]);

  // Redirect if it's a Group 1 log (Concert, Theater, Event) as they don't use chat anymore
  useEffect(() => {
    if (log && isConcertOrTheater) {
      navigate('/', { replace: true });
    }
  }, [log, isConcertOrTheater, navigate]);

  if (!log || isConcertOrTheater) {
    return <div className="p-8 text-center text-gray-500">{t.reviewNotFound}</div>;
  }

  const memberName = isConcertOrTheater 
    ? (log.eventName || log.eventType)
    : (logMembers[0] ? getMemberName(logMembers[0], userProfile.language) : (log.memberNickname || t.noMemberAssigned));
  const memberImage = logMembers[0]?.imageUrl;

  const ddayInfo = React.useMemo(() => {
    if (!log?.ddayDate) return null;
    const targetDate = new Date(log.ddayDate);
    const eventDate = new Date(log.date);
    const diffTime = eventDate.getTime() - targetDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const sign = diffDays >= 0 ? '+' : '';
    return {
      label: log.ddayLabel || t.dday,
      value: `D${sign}${diffDays === 0 ? '-Day' : diffDays}`
    };
  }, [log, t.dday]);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    if (textareaRef.current) {
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
      });
    }
  };

  const handleSend = (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    if ((!message?.trim() && !chatImageUrl) || !id) return;
    
    setIsSaving(true);
    addChatMessage(id, {
      sender: currentSender,
      text: message?.trim() || '',
      imageUrl: chatImageUrl || undefined,
      timestamp: Date.now()
    });
    
    setMessage('');
    setChatImageUrl('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
    
    setTimeout(() => setIsSaving(false), 1000);
  };

  const handleChatImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setChatImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleContentImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditContentImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleDeleteLog = () => {
    if (id) {
      deleteLog(id);
      navigate(-1);
    }
  };

  const handleUpdateMessage = () => {
    if (id && editingMessage) {
      updateChatMessage(id, editingMessage.id, { text: editMessageText });
      setEditingMessage(null);
      const { showToast } = useStore.getState();
      showToast(t.saveSuccess);
    }
  };

  const handleUpdateContent = () => {
    if (id && log) {
      setIsSaving(true);
      const { updateLog, showToast } = useStore.getState();
      updateLog(id, { content: editContentText, imageUrl: editContentImageUrl || undefined });
      setIsEditingContent(false);
      showToast(t.saveSuccess);
      setTimeout(() => {
        setIsSaving(false);
        navigate('/'); // Redirect to home after saving
      }, 1000);
    }
  };

  const handleDeleteMessage = () => {
    if (id && editingMessage) {
      deleteChatMessage(id, editingMessage.id);
      setEditingMessage(null);
    }
  };

  const openEditDrawer = (msg: ChatMessage) => {
    setEditingMessage(msg);
    setEditMessageText(msg.text);
  };

  const SENDER_TABS = [
    { id: 'me', label: t.me, color: 'bg-theme-500 text-white border-theme-500' },
    { id: 'member', label: memberName, color: 'bg-white text-gray-800 border-gray-300' },
    { id: 'staff', label: t.staff, color: 'bg-gray-500 text-white border-gray-500' },
    { id: 'inner', label: t.innerVoice, color: 'bg-purple-100 text-purple-700 border-purple-200' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#f5f5f5]">
      {/* Header */}
      <header className="px-4 py-3 bg-white border-b border-gray-200 flex items-center sticky top-0 z-10 shadow-sm">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 mr-2 rounded-full hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-800" />
        </button>
        
        <div className="flex items-center flex-1">
          {!isConcertOrTheater && logMembers.length > 0 ? (
            <div className="flex -space-x-2 overflow-hidden mr-3">
              {logMembers.slice(0, 2).map((m, i) => (
                <div key={m?.id} className="w-10 h-10 rounded-full bg-theme-100 flex items-center justify-center overflow-hidden border border-theme-200 ring-2 ring-white">
                  {m?.imageUrl ? (
                    <img src={m.imageUrl} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    <Mic2 className="w-5 h-5 text-theme-400" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-theme-50 flex items-center justify-center mr-3 border border-theme-100">
              <Icon className="w-5 h-5 text-theme-500" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-black text-gray-900 leading-tight truncate flex items-center">
              {isConcertOrTheater ? (log.eventName || log.eventType) : (logMembers[0] ? getMemberName(logMembers[0], userProfile.language) : (log.memberNickname || log.eventName || log.eventType))}
              {ddayInfo && (
                <Badge variant="outline" className="ml-2 bg-theme-50 text-theme-600 border-theme-100 text-[10px] font-black px-2 py-0 h-5 whitespace-nowrap">
                  {ddayInfo.label} {ddayInfo.value}
                </Badge>
              )}
            </h1>
            <p className="text-xs text-gray-500 font-medium">
              {format(new Date(log.date), 'yyyy.MM.dd')} • {log.eventType}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <div className={cn("text-xs text-gray-400 transition-opacity duration-300", isSaving ? "opacity-100" : "opacity-0")}>
            {t.saved}
          </div>
          <button 
            onClick={() => {
              if (isConcertOrTheater) {
                if (isEditingContent) {
                  handleUpdateContent();
                } else {
                  setEditContentText(log.content || '');
                  setIsEditingContent(true);
                }
              } else {
                // For Online/Offline, "Save Review" just goes home as requested
                const { showToast } = useStore.getState();
                showToast(t.saveSuccess);
                navigate('/');
              }
            }}
            className={cn(
              "p-2 transition-colors rounded-full",
              isEditingContent || !isConcertOrTheater ? "text-theme-600 bg-theme-50" : "text-gray-400 hover:text-theme-500 hover:bg-theme-50"
            )}
            title={isConcertOrTheater ? (isEditingContent ? t.save : t.edit) : t.saveReview}
          >
            {isEditingContent || !isConcertOrTheater ? <Save className="w-5 h-5" /> : <Edit2 className="w-5 h-5" />}
          </button>
          <button 
            onClick={() => setIsDeleteDialogOpen(true)} 
            className="p-2 -mr-2 text-gray-400 hover:text-red-500 transition-colors rounded-full hover:bg-red-50"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Event Info Banner */}
      {(log.eventName || log.location) && (
        <div className="bg-white/80 backdrop-blur-sm px-4 py-2 text-xs text-center text-gray-500 border-b border-gray-100">
          {log.eventName && <span className="font-semibold text-gray-700">{log.eventName}</span>}
          {log.eventName && log.location && ' @ '}
          {log.location}
        </div>
      )}

      {/* Chat Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {/* Main Log Content (for Concerts, Events, etc.) */}
        {isConcertOrTheater ? (
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
            {isEditingContent ? (
              <div className="space-y-4">
                {editContentImageUrl && (
                  <div className="relative inline-block rounded-xl overflow-hidden border border-gray-200">
                    <img src={editContentImageUrl} alt="Edit preview" className="w-full object-cover max-h-[300px]" />
                    <button
                      type="button"
                      onClick={() => setEditContentImageUrl('')}
                      className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <div className="relative">
                  <textarea
                    value={editContentText}
                    onChange={(e) => setEditContentText(e.target.value)}
                    className="w-full min-h-[300px] p-0 text-sm text-gray-800 whitespace-pre-wrap leading-relaxed border-none focus:ring-0 resize-none outline-none"
                    autoFocus
                  />
                  <div className="absolute bottom-0 left-0">
                    <input 
                      type="file" 
                      id="content-image-upload"
                      onChange={handleContentImageUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button
                      type="button"
                      onClick={() => document.getElementById('content-image-upload')?.click()}
                      className="p-2 text-gray-400 hover:text-theme-500 hover:bg-theme-50 rounded-full transition-colors flex items-center space-x-1"
                    >
                      <ImagePlus className="w-5 h-5" />
                      <span className="text-xs font-medium">{t.photoAttach}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {log.imageUrl && <img src={log.imageUrl} alt="Log attachment" className="w-full object-cover max-h-[300px] rounded-xl mb-4" />}
                <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{log.content}</p>
              </>
            )}
          </div>
        ) : log.content && (
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
            {log.imageUrl && <img src={log.imageUrl} alt="Log attachment" className="w-full object-cover max-h-[300px] rounded-xl mb-4" />}
            <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{log.content}</p>
          </div>
        )}

        {log.chatMessages?.length === 0 && !log.content ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-2">
            <p className="text-sm">{t.chatGuide}</p>
          </div>
        ) : (
          log.chatMessages?.map((msg) => {
            if (msg.sender === 'inner') {
              return (
                <div key={msg.id} className="flex flex-col items-center my-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => openEditDrawer(msg)}>
                  <div className="flex flex-col items-center max-w-[80%]">
                    {msg.imageUrl && <img src={msg.imageUrl} alt="Attached" className="rounded-lg mb-2 max-h-[200px] object-cover" />}
                    <span className="text-xs italic text-gray-500 text-center px-4 whitespace-pre-wrap break-words">
                      {msg.text}
                    </span>
                  </div>
                </div>
              );
            }

            if (msg.sender === 'staff') {
              return (
                <div key={msg.id} className="flex flex-col items-center my-3 px-4 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => openEditDrawer(msg)}>
                  <div className="flex flex-col items-center max-w-[80%]">
                    {msg.imageUrl && <img src={msg.imageUrl} alt="Attached" className="rounded-lg mb-2 max-h-[200px] object-cover" />}
                    <div className="flex items-center space-x-1.5 text-gray-500">
                      <User className="w-4 h-4 flex-shrink-0" />
                      <span className="text-sm font-medium text-center whitespace-pre-wrap break-words">
                        {msg.text}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            const isMember = msg.sender === 'member';

            return (
              <div key={msg.id} className={`flex ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end mb-4 group`}>
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex-shrink-0 overflow-hidden border border-gray-200 flex items-center justify-center ${isMe ? 'ml-2 bg-gray-100' : 'mr-2 bg-theme-100'}`}>
                  {isMe ? (
                    userProfile.imageUrl ? <img src={userProfile.imageUrl} alt="Me" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-gray-400" />
                  ) : (
                    memberImage ? <img src={memberImage} alt={memberName} className="w-full h-full object-cover" /> : <span className="text-theme-500 font-bold text-xs">{memberName.charAt(0)}</span>
                  )}
                </div>

                {/* Bubble */}
                <div 
                  onClick={() => openEditDrawer(msg)}
                  className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm shadow-sm cursor-pointer hover:opacity-90 transition-opacity ${
                    isMe ? 'bg-theme-500 text-white rounded-br-sm' : 
                    'bg-white rounded-bl-sm border border-gray-200'
                  }`}
                  style={isMember && log.memberColor ? { color: log.memberColor, fontWeight: '500' } : {}}
                >
                  {msg.imageUrl && <img src={msg.imageUrl} alt="Attached" className="w-full rounded-lg mb-2 object-cover max-h-[200px]" />}
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input Area */}
      {!isConcertOrTheater && (
        <div className="bg-white border-t border-gray-200 pb-safe">
          {/* Image Preview */}
          {chatImageUrl && (
            <div className="px-3 pt-2 bg-white relative">
              <div className="relative inline-block">
                <img src={chatImageUrl} alt="attachment" className="h-16 rounded-lg border border-gray-200 object-cover" />
                <button 
                  type="button" 
                  onClick={() => setChatImageUrl('')} 
                  className="absolute -top-2 -right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Sender Tabs */}
          <div className="flex justify-center space-x-2 px-3 py-2 bg-gray-50 border-b border-gray-200 overflow-x-auto scrollbar-hide">
            {SENDER_TABS.map(tab => {
              const isSelected = currentSender === tab.id;
              const isMember = tab.id === 'member';
              
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCurrentSender(tab.id as SenderType)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border",
                    isSelected ? tab.color : "bg-white text-gray-500 border-gray-200 hover:bg-gray-100"
                  )}
                  style={isSelected && isMember && log.memberColor ? { 
                    color: log.memberColor, 
                    borderColor: log.memberColor, 
                    backgroundColor: `${log.memberColor}15` 
                  } : {}}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSend} className="flex items-end space-x-2 p-3">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleChatImageUpload} 
              accept="image/*" 
              className="hidden" 
            />
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 mb-0.5 text-gray-400 hover:text-theme-500 transition-colors flex-shrink-0"
            >
              <ImagePlus className="w-6 h-6" />
            </button>
            <textarea
              ref={textareaRef}
              value={message}
              onChange={handleInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder={t.messageInputPlaceholder}
              className="flex-1 bg-gray-100 border-transparent focus-visible:ring-theme-500 focus-visible:outline-none rounded-2xl px-4 py-2.5 resize-none overflow-y-auto min-h-[40px] max-h-[120px] text-sm"
              rows={1}
            />
            <button 
              type="submit" 
              disabled={!message?.trim() && !chatImageUrl}
              className={`p-2 mb-0.5 rounded-full transition-colors flex-shrink-0 active:scale-95 transform-gpu ${
                (message?.trim() || chatImageUrl) ? 'bg-theme-500 text-white' : 'bg-gray-200 text-gray-400'
              }`}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* Delete Log Confirmation Modal */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="w-[90vw] max-w-[400px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-900">{t.deleteReview}</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
            {t.deleteReviewConfirm}
          </div>
          <div className="flex space-x-3 mt-2">
            <Button variant="outline" className="flex-1 rounded-xl py-6" onClick={() => setIsDeleteDialogOpen(false)}>
              {t.cancel}
            </Button>
            <Button variant="destructive" className="flex-1 rounded-xl py-6 font-bold" onClick={handleDeleteLog}>
              {t.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Message Drawer (Bottom Sheet Simulation) */}
      {editingMessage && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-5 pb-safe animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-gray-900">{t.editChat}</h3>
              <button onClick={() => setEditingMessage(null)} className="p-1 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <textarea
              value={editMessageText}
              onChange={(e) => setEditMessageText(e.target.value)}
              className="w-full p-4 border border-gray-200 rounded-xl mb-6 min-h-[120px] resize-none focus:ring-2 focus:ring-theme-500 focus:border-transparent outline-none text-sm"
              placeholder={t.editChatPlaceholder}
            />
            
            <div className="flex justify-between items-center">
              <button 
                onClick={handleDeleteMessage} 
                className="p-3 text-red-500 hover:bg-red-50 rounded-full transition-colors flex items-center justify-center"
                aria-label="메시지 삭제"
              >
                <Trash2 className="w-6 h-6" />
              </button>
              <Button 
                onClick={handleUpdateMessage} 
                className="bg-theme-500 hover:bg-theme-600 text-white px-8 py-6 rounded-xl font-bold"
              >
                {t.save}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
