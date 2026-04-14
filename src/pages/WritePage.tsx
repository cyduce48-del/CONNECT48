import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useStore, EventType } from '../store';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { ImagePlus, X, Music, Ticket, Laptop, HandHeart, Star, Check, RotateCcw, ChevronRight, Plus, Palette } from 'lucide-react';
import { TRANSLATIONS } from '../components/LanguageSelector';
import { cn, getMemberName, getTranslatedEventType } from '../lib/utils';
import { ImageCropper } from '../components/ImageCropper';

const EVENT_TYPES: EventType[] = ['온라인', '오프라인', '이벤트', '콘서트', '극장 공연'];

const EVENT_ICONS: Record<string, React.ElementType> = {
  '온라인': Laptop,
  '오프라인': HandHeart,
  '이벤트': Star,
  '콘서트': Music,
  '극장 공연': Ticket,
};

const EVENT_COLORS: Record<string, string> = {
  '온라인': 'bg-[#AEEEEE] text-teal-900 border-[#AEEEEE]',
  '오프라인': 'bg-[#D3D3D3] text-gray-900 border-[#D3D3D3]',
  '이벤트': 'bg-[#FEF08A] text-yellow-900 border-[#FEF08A]',
  '콘서트': 'bg-[#F6C1CC] text-theme-900 border-[#F6C1CC]',
  '극장 공연': 'bg-[#CDB4DB] text-purple-900 border-[#CDB4DB]',
};

const MEMBER_COLORS = ['#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#374151'];

const EXTENDED_PALETTE = [
  // Pink/Rose
  '#f43f5e', '#e11d48', '#be123c',
  '#ec4899', '#db2777', '#be185d',
  // Purple/Violet
  '#d946ef', '#c026d3', '#a21caf',
  '#8b5cf6', '#7c3aed', '#6d28d9',
  // Blue/Sky
  '#3b82f6', '#2563eb', '#1d4ed8',
  '#0ea5e9', '#0284c7', '#0369a1',
  // Green/Teal
  '#10b981', '#059669', '#047857',
  '#14b8a6', '#0d9488', '#0f766e',
  // Yellow/Orange
  '#f59e0b', '#d97706', '#b45309',
  '#f97316', '#ea580c', '#c2410c',
  // Red
  '#ef4444', '#dc2626', '#b91c1c',
  // Gray/Neutral
  '#64748b', '#475569', '#334155',
  '#71717a', '#52525b', '#3f3f46'
];

import { GROUPS } from '../lib/constants';

export default function WritePage() {
  const navigate = useNavigate();
  const { members, addLog, userProfile, draftLog, setDraftLog, showToast } = useStore();
  const t = TRANSLATIONS[userProfile.language];
  
  const groupColor = GROUPS.find(g => g.name === userProfile.selectedGroup)?.color || '#ec4899';
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [eventType, setEventType] = useState<EventType>('콘서트');
  
  // Group 1 Fields (Concert, Theater, Event)
  const [eventName, setEventName] = useState('');
  const [location, setLocation] = useState('');
  const [ticketInfo, setTicketInfo] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  
  // Group 2 Fields (Online, Offline)
  const [sessionInfo, setSessionInfo] = useState('');
  const [memberNickname, setMemberNickname] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [memberColor, setMemberColor] = useState(MEMBER_COLORS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraftDialogOpen, setIsDraftDialogOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [step, setStep] = useState(1);

  const contentRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isGroup1 = ['콘서트', '극장 공연', '이벤트'].includes(eventType);
  const isGroup2 = ['온라인', '오프라인'].includes(eventType);

  // Load draft on mount
  useEffect(() => {
    if (draftLog) {
      setIsDraftDialogOpen(true);
    }
  }, []);

  const restoreDraft = () => {
    if (!draftLog) return;
    
    if (draftLog.date) setDate(draftLog.date);
    if (draftLog.eventType) setEventType(draftLog.eventType);
    if (draftLog.eventName) setEventName(draftLog.eventName);
    if (draftLog.location) setLocation(draftLog.location);
    if (draftLog.ticketInfo) setTicketInfo(draftLog.ticketInfo);
    if (draftLog.content) setContent(draftLog.content);
    if (draftLog.imageUrl) setImageUrl(draftLog.imageUrl);
    if (draftLog.sessionInfo) setSessionInfo(draftLog.sessionInfo);
    if (draftLog.memberNickname) setMemberNickname(draftLog.memberNickname);
    if (draftLog.memberIds) setMemberIds(draftLog.memberIds);
    if (draftLog.memberColor) setMemberColor(draftLog.memberColor);
    
    setIsDraftDialogOpen(false);
  };

  // Save draft on change
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isSubmitting) return;
      
      const hasContent = eventName || content || location || ticketInfo || sessionInfo || memberNickname || memberIds.length > 0;
      
      if (hasContent) {
        setDraftLog({
          date,
          eventType,
          eventName,
          location,
          ticketInfo,
          content,
          imageUrl,
          sessionInfo,
          memberNickname,
          memberIds,
          memberColor,
        });
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [date, eventType, eventName, location, ticketInfo, content, imageUrl, sessionInfo, memberNickname, memberIds, memberColor, isSubmitting]);

  const toggleMember = (id: string) => {
    setMemberIds(prev => {
      const isRemoving = prev.includes(id);
      const next = isRemoving ? prev.filter(mId => mId !== id) : [...prev, id];
      
      // If adding the first member, automatically set nickname
      if (!isRemoving && next.length === 1) {
        const member = members.find(m => m.id === id);
        if (member) {
          setMemberNickname(getMemberName(member, userProfile.language));
        }
      } else if (isRemoving && next.length === 0) {
        setMemberNickname('');
      }
      
      return next;
    });
  };

  // Auto-resize content textarea
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.style.height = 'auto';
      contentRef.current.style.height = `${Math.min(contentRef.current.scrollHeight, 400)}px`;
    }
  }, [content]);

  // Auto-focus content field when switching to Group 1
  useEffect(() => {
    if (isGroup1 && contentRef.current) {
      contentRef.current.focus();
    }
  }, [eventType, isGroup1]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('handleSubmit called, eventType:', eventType, 'isGroup1:', isGroup1);
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    
    if (isGroup1) {
      console.log('Group 1 validation:', { eventName, content });
      if (!eventName || !content) {
        console.log('Group 1 validation failed');
        setIsSubmitting(false);
        return;
      }
      console.log('Group 1 validation passed, adding log');
      const newLogId = addLog({
        date,
        eventType,
        eventName,
        location,
        ticketInfo,
        content,
        memberIds: [], // Clear member info to prevent mixing
        memberNickname: '',
        sessionInfo: '',
        memberColor: '',
        imageUrl: imageUrl || undefined,
      });
      // Clear draft on success
      setDraftLog(null);
      showToast(t.saveSuccess);
      // Navigate to the Home page for Group 1 events
      console.log('Navigating to Home');
      navigate('/');
    } else {
      console.log('Group 2 validation:', { memberIds });
      if (memberIds.length === 0) {
        console.log('Group 2 validation failed');
        setIsSubmitting(false);
        return;
      }
      console.log('Group 2 validation passed, adding log');
      const newLogId = addLog({
        date,
        eventType,
        eventName,
        location: eventType === '온라인' ? t.onlinePlace : location,
        sessionInfo,
        memberNickname,
        memberIds,
        memberColor,
        content: '', // Chat will handle the content
        imageUrl: imageUrl || undefined,
      });
      // Clear draft on success
      setDraftLog(null);
      showToast(t.saveSuccess);
      console.log('Navigating to /chat/' + newLogId);
      navigate(`/chat/${newLogId}?openInput=true`);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCropImageSrc(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleCropComplete = (croppedUrl: string) => {
    setImageUrl(croppedUrl);
    setCropImageSrc(null);
  };

  const getPlaceholder = () => {
    if (eventType === '콘서트') return t.placeholderConcert || '콘서트 후기를 자유롭게 작성해주세요...';
    if (eventType === '극장 공연') return t.placeholderTheater || '극장 공연 후기를 자유롭게 작성해주세요...';
    if (eventType === '이벤트') return t.placeholderEvent || '이벤트 후기를 자유롭게 작성해주세요...';
    return t.placeholderContent;
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <header className="px-4 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
        <h1 className="text-lg font-bold text-gray-900" style={{ color: groupColor }}>{t.write}</h1>
        {isGroup2 && (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!eventName || (!location && eventType !== '온라인') || memberIds.length === 0 || isSubmitting}
            className={cn(
              "px-3 py-1.5 rounded-full font-bold transition-all active:scale-95 text-sm",
              (!eventName || (!location && eventType !== '온라인') || memberIds.length === 0 || isSubmitting)
                ? "text-gray-300"
                : "text-theme-500 hover:bg-theme-50"
            )}
            style={(!eventName || (!location && eventType !== '온라인') || memberIds.length === 0 || isSubmitting) ? {} : { color: groupColor }}
          >
            {t.next}
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-4 scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        <form onSubmit={handleSubmit} className="space-y-6 pb-10">
          
          {isGroup2 ? (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Category Selection */}
              <div className="space-y-3">
                <Label className="text-gray-700 font-medium">{t.selectCategory}</Label>
                <div className="flex flex-wrap gap-2">
                  {EVENT_TYPES.map((type) => {
                    const isSelected = eventType === type;
                    const Icon = EVENT_ICONS[type];
                    const typeLabel = getTranslatedEventType(type, userProfile.language);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setEventType(type);
                          if (type === '온라인') setLocation('온라인');
                          else if (eventType === '온라인') setLocation('');
                          
                          if (['콘서트', '극장 공연', '이벤트'].includes(type)) {
                            setMemberIds([]);
                            setMemberNickname('');
                            setSessionInfo('');
                            setStep(1); // Reset step if switching to Group 1
                          }
                        }}
                        className={cn(
                          "px-4 py-2 rounded-full text-sm font-medium transition-all border flex items-center",
                          isSelected
                            ? `${EVENT_COLORS[type]} shadow-sm`
                            : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                        )}
                      >
                        <Icon className={cn("w-4 h-4 mr-1.5", isSelected ? "opacity-80" : "text-gray-400")} />
                        {typeLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date */}
              <div className="space-y-2">
                <Label htmlFor="date" className="text-gray-700 font-medium">{t.date}</Label>
                <Input 
                  id="date" 
                  type="date" 
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="border-gray-200 focus-visible:ring-0 focus-visible:border-gray-400"
                  style={{ '--tw-ring-color': groupColor } as any}
                />
              </div>

              {/* Event Name */}
              <div className="space-y-2">
                <Label htmlFor="eventName" className="text-gray-700 font-medium">{t.eventName}</Label>
                <Input 
                  id="eventName" 
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder={t.placeholderEventName2}
                  className="border-gray-200 focus-visible:ring-0 focus-visible:border-gray-400 font-black rounded-xl h-11"
                  style={{ '--tw-ring-color': groupColor } as any}
                />
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location" className="text-gray-700 font-medium">{t.location}</Label>
                <Input 
                  id="location" 
                  value={eventType === '온라인' ? t.onlinePlace : location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={eventType === '온라인'}
                  placeholder={eventType === '온라인' ? t.onlinePlace : t.offlinePlace}
                  className={cn("border-gray-200 focus-visible:ring-theme-500 rounded-xl h-11", eventType === '온라인' && "bg-gray-50 text-gray-500")}
                />
              </div>

              {/* Session Info (부수/장수) */}
              <div className="space-y-2">
                <Label htmlFor="sessionInfo" className="text-gray-700 font-medium">{t.partTicket}</Label>
                <Input 
                  id="sessionInfo" 
                  value={sessionInfo}
                  onChange={(e) => setSessionInfo(e.target.value)}
                  placeholder={t.placeholderSession}
                  className="border-gray-200 focus-visible:ring-theme-500 rounded-xl h-11"
                />
              </div>

              {/* Member Selection */}
              <div className="space-y-3">
                <Label className="text-gray-700 font-medium">{t.memberSelect}</Label>
                <div className="max-h-48 overflow-y-auto pr-1 space-y-2 custom-scrollbar border border-gray-100 rounded-2xl p-2">
                  {members.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member.id)}
                      className={cn(
                        "w-full flex items-center p-3 rounded-xl border transition-all text-left",
                        memberIds.includes(member.id)
                          ? "bg-gray-50 border-gray-200"
                          : "bg-white border-gray-50 text-gray-600 hover:border-gray-100"
                      )}
                      style={memberIds.includes(member.id) ? { borderColor: groupColor, color: groupColor, backgroundColor: `${groupColor}05` } : {}}
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden mr-3 bg-gray-100 flex-shrink-0">
                        {member.imageUrl ? (
                          <img src={member.imageUrl} alt={getMemberName(member, userProfile.language)} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs font-bold text-gray-400">
                            {getMemberName(member, userProfile.language).charAt(0)}
                          </div>
                        )}
                      </div>
                      <span className="text-sm font-bold truncate flex-1">{getMemberName(member, userProfile.language)}</span>
                      {memberIds.includes(member.id) && <Check className="w-4 h-4 ml-2" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Member Nickname */}
              <div className="space-y-2">
                <Label htmlFor="memberNickname" className="text-gray-700 font-medium">{t.memberNickname}</Label>
                <Input 
                  id="memberNickname" 
                  value={memberNickname}
                  onChange={(e) => setMemberNickname(e.target.value)}
                  placeholder={t.placeholderNickname}
                  className="border-gray-200 focus-visible:ring-theme-500 rounded-xl h-11"
                />
              </div>

              {/* Chat Color */}
              <div className="space-y-3 pt-2">
                <Label className="text-gray-700 font-medium">{t.chatColor}</Label>
                <div className="flex flex-wrap gap-3 items-center">
                  {MEMBER_COLORS.map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setMemberColor(color)}
                      className={cn(
                        "w-9 h-9 rounded-full border-2 transition-all",
                        memberColor === color ? "border-gray-900 scale-110 shadow-md" : "border-transparent hover:scale-105"
                      )}
                      style={{ backgroundColor: color }}
                      aria-label={`색상 ${color}`}
                    />
                  ))}
                  
                  {!MEMBER_COLORS.includes(memberColor) && (
                    <button
                      type="button"
                      className="w-9 h-9 rounded-full border-2 border-gray-900 scale-110 shadow-md transition-all"
                      style={{ backgroundColor: memberColor }}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => setIsPaletteOpen(true)}
                    className="w-9 h-9 rounded-full border-2 border-gray-200 hover:scale-105 transition-all flex items-center justify-center bg-gray-50"
                    aria-label="팔레트 열기"
                  >
                    <Palette className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {step === 1 ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="space-y-3">
                    <Label className="text-gray-700 font-medium">{t.selectCategory}</Label>
                    <div className="flex flex-wrap gap-2">
                      {EVENT_TYPES.map((type) => {
                        const isSelected = eventType === type;
                        const Icon = EVENT_ICONS[type];
                        const typeLabel = getTranslatedEventType(type, userProfile.language);
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              setEventType(type);
                              if (type === '온라인') setLocation('온라인');
                              else if (eventType === '온라인') setLocation('');
                              
                              // Clear member data when switching to Group 1 to prevent mixing
                              if (['콘서트', '극장 공연', '이벤트'].includes(type)) {
                                setMemberIds([]);
                                setMemberNickname('');
                                setSessionInfo('');
                              }
                            }}
                            className={cn(
                              "px-4 py-2 rounded-full text-sm font-medium transition-all border flex items-center",
                              isSelected
                                ? `${EVENT_COLORS[type]} shadow-sm`
                                : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                            )}
                          >
                            <Icon className={cn("w-4 h-4 mr-1.5", isSelected ? "opacity-80" : "text-gray-400")} />
                            {typeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="date" className="text-gray-700 font-medium">{t.date}</Label>
                    <Input 
                      id="date" 
                      type="date" 
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="border-gray-200 focus-visible:ring-0 focus-visible:border-gray-400"
                      style={{ '--tw-ring-color': groupColor } as any}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="eventName" className="text-gray-700 font-medium">{t.eventName}</Label>
                    <Input 
                      id="eventName" 
                      value={eventName}
                      onChange={(e) => setEventName(e.target.value)}
                      placeholder={t.placeholderEventName1}
                      className="border-gray-200 focus-visible:ring-0 focus-visible:border-gray-400 font-black rounded-xl h-11"
                      style={{ '--tw-ring-color': groupColor } as any}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location" className="text-gray-700 font-medium">{t.location}</Label>
                    <Input 
                      id="location" 
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={t.placeholderLocation1}
                      className="border-gray-200 focus-visible:ring-theme-500 rounded-xl h-11"
                    />
                  </div>

                  <Button 
                    type="button"
                    onClick={() => {
                      setStep(2);
                      window.scrollTo(0, 0);
                    }}
                    disabled={!eventName || !location}
                    className="w-full text-white py-6 rounded-xl font-bold text-lg shadow-lg mt-4 transition-all active:scale-95 transform-gpu"
                    style={{ backgroundColor: groupColor }}
                  >
                    {t.next}
                  </Button>
                </div>
              ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <button 
                    type="button" 
                    onClick={() => setStep(1)}
                    className="flex items-center text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4 mr-1 rotate-180" />
                    {t.prev}
                  </button>

                  <div className="space-y-2">
                    <Label htmlFor="ticketInfo" className="text-gray-700 font-medium">{t.ticketInfo}</Label>
                    <Input 
                      id="ticketInfo" 
                      value={ticketInfo}
                      onChange={(e) => setTicketInfo(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          contentRef.current?.focus();
                        }
                      }}
                      placeholder={t.placeholderTicket}
                      className="border-gray-200 focus-visible:ring-theme-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="content" className="text-gray-700 font-medium">{t.reviewContent}</Label>
                    <div className="relative border border-gray-200 rounded-xl focus-within:ring-2 focus-within:ring-theme-500 focus-within:border-transparent transition-shadow flex flex-col">
                      {imageUrl && (
                        <div className="p-3 pb-0">
                          <div className="relative inline-block rounded-lg overflow-hidden border border-gray-200">
                            <img src={imageUrl} alt="Preview" className="max-h-40 w-auto object-cover" />
                            <button
                              type="button"
                              onClick={() => setImageUrl('')}
                              className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}
                      <Textarea 
                        id="content" 
                        ref={contentRef}
                        placeholder={getPlaceholder()}
                        className="min-h-[200px] max-h-[400px] overflow-y-auto resize-none border-none focus-visible:ring-0 shadow-none pb-12 pt-3"
                        value={content}
                        onChange={(e) => {
                          setContent(e.target.value);
                          if (contentRef.current) {
                            requestAnimationFrame(() => {
                              if (contentRef.current) {
                                contentRef.current.style.height = 'auto';
                                contentRef.current.style.height = `${Math.min(contentRef.current.scrollHeight, 400)}px`;
                              }
                            });
                          }
                        }}
                      />

                      <div className="absolute bottom-2 left-2">
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleImageUpload} 
                          accept="image/*" 
                          className="hidden" 
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-2 text-gray-400 hover:text-theme-500 hover:bg-theme-50 rounded-full transition-colors flex items-center space-x-1"
                        >
                          <ImagePlus className="w-5 h-5" />
                          <span className="text-xs font-medium">{t.photoAttach}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    className={cn(
                      "w-full text-white py-6 rounded-xl font-bold text-lg shadow-lg mt-8 transition-all active:scale-95 transform-gpu",
                      isSubmitting ? "opacity-70 cursor-not-allowed" : "bg-theme-500 hover:bg-theme-600"
                    )}
                    style={{ backgroundColor: groupColor }}
                    disabled={!eventName || !content || isSubmitting}
                  >
                    {isSubmitting ? t.saving : t.saveReview}
                  </Button>
                </div>
              )}
            </>
          )}
        </form>
      </div>

      {/* Image Cropper */}
      {cropImageSrc && (
        <ImageCropper
          imageSrc={cropImageSrc}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropImageSrc(null)}
        />
      )}

      {/* Palette Dialog */}
      <Dialog open={isPaletteOpen} onOpenChange={setIsPaletteOpen}>
        <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-3xl p-6 border-none">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-center text-gray-900">색상 팔레트</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-6 gap-3 py-4">
            {EXTENDED_PALETTE.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  setMemberColor(color);
                  setIsPaletteOpen(false);
                }}
                className={cn(
                  "w-10 h-10 rounded-full border-2 transition-all mx-auto",
                  memberColor === color ? "border-gray-900 scale-110 shadow-md" : "border-transparent hover:scale-110"
                )}
                style={{ backgroundColor: color }}
                aria-label={`색상 ${color}`}
              />
            ))}
          </div>
          <Button 
            className="w-full mt-4 h-14 rounded-2xl text-white font-bold" 
            style={{ backgroundColor: groupColor }}
            onClick={() => setIsPaletteOpen(false)}
          >
            {t.close}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Draft Restore Dialog */}
      <Dialog open={isDraftDialogOpen} onOpenChange={setIsDraftDialogOpen}>
        <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold flex items-center justify-center">
              <RotateCcw className="w-5 h-5 mr-2 text-theme-500" />
              {t.draftRestoreTitle}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center text-gray-600 text-sm">
            {t.draftRestoreDesc}
          </div>
          <div className="flex space-x-3 mt-2">
            <Button 
              variant="outline" 
              className="flex-1 rounded-xl h-12" 
              onClick={() => {
                setDraftLog(null);
                setIsDraftDialogOpen(false);
              }}
            >
              {t.discard}
            </Button>
            <Button 
              className="flex-1 rounded-xl h-12 text-white font-bold" 
              style={{ backgroundColor: groupColor }}
              onClick={restoreDraft}
            >
              {t.restore}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
