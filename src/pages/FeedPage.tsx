import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useStore, LogEntry, EventType } from '../store';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { 
  Search, Share2, Ticket, Music, Laptop, HandHeart, Star, 
  PieChart, Plus, Calendar, RotateCcw, PenSquare, Sparkles,
  HelpCircle, X as CloseIcon, Filter, ChevronDown, Check, Trash2,
  Edit2, ImagePlus, X
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { cn, getMemberName, getTranslatedEventType } from '../lib/utils';
import { LanguageSelector, TRANSLATIONS } from '../components/LanguageSelector';
import { useThemeColor } from '../hooks/useThemeColor';
import { ImageCropper } from '../components/ImageCropper';

const EVENT_ICONS: Record<string, React.ElementType> = {
  '온라인': Laptop,
  '오프라인': HandHeart,
  '이벤트': Star,
  '콘서트': Music,
  '극장 공연': Ticket,
};

const EVENT_COLORS: Record<string, string> = {
  '온라인': 'bg-[#AEEEEE] text-teal-900',
  '오프라인': 'bg-[#D3D3D3] text-gray-900',
  '이벤트': 'bg-[#FEF08A] text-yellow-900',
  '콘서트': 'bg-[#F6C1CC] text-pink-900',
  '극장 공연': 'bg-[#CDB4DB] text-purple-900',
};

export default function FeedPage() {
  const navigate = useNavigate();
  const logs = useStore(state => state.logs);
  const members = useStore(state => state.members);
  const userProfile = useStore(state => state.userProfile);
  const deleteLog = useStore(state => state.deleteLog);
  const updateLog = useStore(state => state.updateLog);
  const showToast = useStore(state => state.showToast);
  const t = TRANSLATIONS[userProfile.language];
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<EventType[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [hasPhoto, setHasPhoto] = useState<boolean | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [deleteLogId, setDeleteLogId] = useState<string | null>(null);
  const [editingLog, setEditingLog] = useState<LogEntry | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editDdayDate, setEditDdayDate] = useState('');
  const [editDdayLabel, setEditDdayLabel] = useState('');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const categoryRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleExpand = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedLogs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const scrollToCategory = (id: string) => {
    const element = categoryRefs.current[id];
    const container = scrollRef.current;
    if (element && container) {
      const elementRect = element.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const scrollLeft = element.offsetLeft - (containerRect.width / 2) + (elementRect.width / 2);
      container.scrollTo({
        left: scrollLeft,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    const hasSeenGuide = localStorage.getItem('hasSeenReviewGuide');
    if (!hasSeenGuide) {
      setShowGuide(true);
    }
  }, []);

  const closeGuide = () => {
    setShowGuide(false);
    localStorage.setItem('hasSeenReviewGuide', 'true');
  };

  const groupColor = useThemeColor();

  const filteredLogs = React.useMemo(() => {
    let result = logs.filter(log => {
      const matchesSearch = 
        (log.eventName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
         log.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
         log.memberNickname?.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesCategories = selectedCategories.length === 0 || selectedCategories.includes(log.eventType);
      
      const matchesMembers = selectedMemberIds.length === 0 || 
        (log.memberIds && log.memberIds.some(id => selectedMemberIds.includes(id)));

      const logDate = new Date(log.date);
      const matchesStartDate = !startDate || logDate >= new Date(startDate);
      const matchesEndDate = !endDate || logDate <= new Date(endDate);

      const matchesPhoto = hasPhoto === null || (hasPhoto ? (log.imageUrl && log.imageUrl.length > 0) : (!log.imageUrl || log.imageUrl.length === 0));

      return matchesSearch && matchesCategories && matchesMembers && matchesStartDate && matchesEndDate && matchesPhoto;
    });

    return result.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [logs, searchTerm, selectedCategories, selectedMemberIds, startDate, endDate, sortBy, hasPhoto]);

  const toggleCategory = (type: EventType) => {
    setSelectedCategories(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleMemberFilter = (id: string) => {
    setSelectedMemberIds(prev => 
      prev.includes(id) ? prev.filter(mId => mId !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategories([]);
    setSelectedMemberIds([]);
    setStartDate('');
    setEndDate('');
  };

  const handleShare = async (e: React.MouseEvent, log: LogEntry) => {
    e.stopPropagation();
    const dateStr = format(new Date(log.date), userProfile.language === 'KR' ? 'yyyy년 MM월 dd일' : userProfile.language === 'JP' ? 'yyyy年MM月dd日' : 'MMM d, yyyy');
    const shareText = `[Connect48] ${dateStr} ${log.eventType}: ${log.eventName || log.memberNickname}\n\n${t.shareAppHashtags}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: t.shareRecord,
          text: shareText,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      showToast(t.copyClipboard);
      navigator.clipboard.writeText(shareText);
    }
  };

  const handleAppShare = async () => {
    const shareText = `${t.shareAppText}\n${t.shareAppHashtags}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Connect48',
          text: shareText,
          url: window.location.origin,
        });
      } catch (err) {
        console.error('App share failed:', err);
      }
    } else {
      showToast(t.copyAppLink);
      navigator.clipboard.writeText(`${shareText}\n${window.location.origin}`);
    }
  };

  const handleEditClick = (e: React.MouseEvent, log: LogEntry) => {
    e.stopPropagation();
    setEditingLog(log);
    setEditContent(log.content);
    setEditImageUrl(log.imageUrl || '');
    setEditDdayDate(log.ddayDate || '');
    setEditDdayLabel(log.ddayLabel || '');
  };

  const handleSaveEdit = () => {
    if (editingLog) {
      updateLog(editingLog.id, {
        content: editContent,
        imageUrl: editImageUrl || undefined,
        ddayDate: editDdayDate || undefined,
        ddayLabel: editDdayLabel || undefined,
      });
      setEditingLog(null);
      showToast(t.saveSuccess);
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
    setEditImageUrl(croppedUrl);
    setCropImageSrc(null);
  };

  const handleCardClick = (log: LogEntry, isConcertOrTheater: boolean) => {
    // Use requestAnimationFrame to allow the active:scale-98 touch feedback to render before navigating
    if (window.navigator.vibrate) {
      window.navigator.vibrate(5); // Subtle haptic feedback
    }
    
    if (isConcertOrTheater) {
      setExpandedLogs(prev => ({ ...prev, [log.id]: !prev[log.id] }));
      return;
    }

    requestAnimationFrame(() => {
      setTimeout(() => {
        navigate(`/chat/${log.id}?openInput=true`);
      }, 60); // Slightly longer delay for mobile to ensure animation visibility
    });
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="px-4 py-4 bg-white border-b border-pink-100 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center space-x-2 cursor-pointer active:scale-95 transition-transform" onClick={() => {
          resetFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: groupColor }}>
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-black text-gray-900 tracking-tight">Connect48</h1>
        </div>
        <div className="flex items-center space-x-1">
          <button 
            onClick={handleAppShare}
            className="p-2 hover:bg-gray-50 rounded-full transition-colors text-gray-600 hover:text-pink-500"
            title={t.shareApp}
          >
            <Share2 className="w-5 h-5" />
          </button>
          <button 
            onClick={() => navigate('/report')}
            className="p-2 hover:bg-gray-50 rounded-full transition-colors text-gray-600 hover:text-pink-500"
            title={t.report}
          >
            <PieChart className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setShowGuide(true)}
            className="p-2 hover:bg-gray-50 rounded-full transition-colors text-gray-600 hover:text-pink-500"
            title={t.guideTitle}
          >
            <HelpCircle className="w-5 h-5" />
          </button>
          <LanguageSelector />
        </div>
      </header>

      <div className="px-4 py-3 bg-white border-b border-gray-100 sticky top-[65px] z-10">
        <div className="flex items-center justify-between mb-2">
          <div 
            ref={scrollRef}
            className="flex items-center space-x-2 overflow-x-auto no-scrollbar pb-1 flex-1 pr-10 scroll-smooth"
          >
            <div 
              ref={el => categoryRefs.current['all'] = el}
              className="shrink-0"
            >
              <Badge 
                variant={selectedCategories.length === 0 ? 'default' : 'outline'}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs transition-colors active:scale-95 transform-gpu",
                  selectedCategories.length === 0 ? "text-white" : "text-gray-500 hover:border-pink-200"
                )}
                style={selectedCategories.length === 0 ? { backgroundColor: groupColor } : {}}
                onClick={() => {
                  setSelectedCategories([]);
                  scrollToCategory('all');
                }}
              >
                {t.all}
              </Badge>
            </div>
            {(['온라인', '오프라인', '이벤트', '콘서트', '극장 공연'] as EventType[]).map(type => {
              const isSelected = selectedCategories.includes(type);
              const typeLabel = getTranslatedEventType(type, userProfile.language);
              return (
                <div 
                  key={type}
                  ref={el => categoryRefs.current[type] = el}
                  className="shrink-0"
                >
                  <Badge 
                    variant={isSelected ? 'default' : 'outline'}
                    className={cn(
                      "cursor-pointer whitespace-nowrap rounded-full px-4 py-1.5 text-xs transition-colors active:scale-95 transform-gpu",
                      isSelected ? "text-white" : "text-gray-500 hover:border-pink-200"
                    )}
                    style={isSelected ? { backgroundColor: groupColor } : {}}
                    onClick={() => {
                      toggleCategory(type);
                      scrollToCategory(type);
                    }}
                  >
                    {typeLabel}
                  </Badge>
                </div>
              );
            })}
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={cn("p-2 rounded-xl transition-all ml-2 flex items-center space-x-1", showFilters ? "bg-gray-100 text-pink-500 shadow-inner" : "text-gray-400 hover:bg-gray-50")}
            style={showFilters ? { color: groupColor, backgroundColor: `${groupColor}15` } : {}}
          >
            <Filter className="w-4 h-4" />
            <ChevronDown className={cn("w-3 h-3 transition-transform", showFilters && "rotate-180")} />
          </button>
        </div>

        {showFilters && (
          <div className="mt-3 space-y-4 animate-in slide-in-from-top-2 duration-300">
            {/* Sorting and Photo Filter */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">정렬</label>
                <Select value={sortBy} onValueChange={(val: 'newest' | 'oldest') => setSortBy(val)}>
                  <SelectTrigger className="h-10 bg-gray-50 border-none rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">최신순</SelectItem>
                    <SelectItem value="oldest">오래된순</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">사진 포함</label>
                <Select value={hasPhoto === null ? 'all' : hasPhoto.toString()} onValueChange={(val) => setHasPhoto(val === 'all' ? null : val === 'true')}>
                  <SelectTrigger className="h-10 bg-gray-50 border-none rounded-xl text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    <SelectItem value="true">있음</SelectItem>
                    <SelectItem value="false">없음</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Integrated Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder={t.searchPlaceholder} 
                className="pl-9 h-11 bg-gray-50 border-none rounded-2xl text-sm focus-visible:ring-2 focus-visible:ring-pink-500 shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Date Range Filter */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">{t.startDate}</label>
                <Input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-10 bg-gray-50 border-none rounded-xl text-xs focus-visible:ring-2 focus-visible:ring-pink-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">{t.endDate}</label>
                <Input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-10 bg-gray-50 border-none rounded-xl text-xs focus-visible:ring-2 focus-visible:ring-pink-500"
                />
              </div>
            </div>

            {/* Member Multi-select (Vertical Scroll) */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">{t.filterMembers}</label>
              <div className="max-h-32 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
                {members.map(member => {
                  const isSelected = selectedMemberIds.includes(member.id);
                  return (
                    <button
                      key={member.id}
                      onClick={() => toggleMemberFilter(member.id)}
                      className={cn(
                        "w-full flex items-center justify-between p-2 rounded-xl text-xs transition-all",
                        isSelected ? "bg-pink-50 text-pink-600 font-bold" : "hover:bg-gray-50 text-gray-600"
                      )}
                      style={isSelected ? { color: groupColor, backgroundColor: `${groupColor}10` } : {}}
                    >
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-full overflow-hidden bg-gray-100">
                          {member.imageUrl ? (
                            <img src={member.imageUrl} alt={getMemberName(member, userProfile.language)} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-gray-400">
                              {getMemberName(member, userProfile.language).charAt(0)}
                            </div>
                          )}
                        </div>
                        <span>{getMemberName(member, userProfile.language)}</span>
                      </div>
                      {isSelected && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reset Button */}
            <Button 
              variant="ghost" 
              className="w-full h-10 rounded-xl text-xs font-bold text-gray-400 hover:text-pink-500 hover:bg-pink-50"
              onClick={resetFilters}
            >
              <RotateCcw className="w-3 h-3 mr-2" />
              {t.clearFilters}
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto pb-24 scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 space-y-3">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
              <PenSquare className="w-8 h-8 text-gray-300" />
            </div>
            <p className="text-sm font-medium text-center px-6">{t.noReviews}</p>
            <Button 
              variant="outline" 
              className="rounded-full border-pink-200 text-pink-500 hover:bg-pink-50"
              onClick={() => navigate('/write')}
              style={{ color: groupColor, borderColor: `${groupColor}40` }}
            >
              {t.newReview}
            </Button>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const Icon = EVENT_ICONS[log.eventType];
            const logMembers = log.memberIds?.map(id => members.find(m => m.id === id)).filter(Boolean) || [];
            const isConcertOrTheater = ['콘서트', '극장 공연', '이벤트'].includes(log.eventType);

            return (
              <Card 
                key={log.id} 
                className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-[box-shadow,transform] active:scale-[0.98] group cursor-pointer"
                onClick={() => handleCardClick(log, isConcertOrTheater)}
                style={{ '--tw-ring-color': `${groupColor}20` } as React.CSSProperties}
              >
                <CardContent className="p-0">
                  {log.imageUrl && (
                    <div className="h-48 w-full overflow-hidden relative">
                      <img src={log.imageUrl} alt="Event" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center space-x-2">
                        {!isConcertOrTheater ? (
                          <div className="flex -space-x-2 overflow-hidden">
                            {logMembers.length > 0 ? (
                              logMembers.slice(0, 3).map((m, i) => (
                                <div key={m?.id} className="inline-block h-9 w-9 rounded-full ring-2 ring-white overflow-hidden bg-gray-100">
                                  {m?.imageUrl ? (
                                    <img src={m.imageUrl} alt={getMemberName(m, userProfile.language)} className="h-full w-full object-cover" />
                                  ) : (
                                    <div className="h-full w-full flex items-center justify-center text-[10px] font-bold text-gray-400">
                                      {getMemberName(m, userProfile.language).charAt(0)}
                                    </div>
                                  )}
                                </div>
                              ))
                            ) : (
                              <div className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-50 text-gray-400" style={{ color: groupColor, backgroundColor: `${groupColor}10` }}>
                                <Icon className="w-5 h-5" />
                              </div>
                            )}
                            {logMembers.length > 3 && (
                              <div className="flex items-center justify-center h-9 w-9 rounded-full ring-2 ring-white bg-gray-100 text-[10px] font-bold text-gray-400">
                                +{logMembers.length - 3}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-50 text-gray-400" style={{ color: groupColor, backgroundColor: `${groupColor}10` }}>
                            <Icon className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <button 
                          onClick={(e) => handleShare(e, log)}
                          className="p-2 text-gray-400 hover:text-pink-500 hover:bg-pink-50 rounded-full transition-colors"
                          style={{ '--hover-color': groupColor } as React.CSSProperties}
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        {isConcertOrTheater && (
                          <button 
                            onClick={(e) => handleEditClick(e, log)}
                            className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteLogId(log.id);
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-black text-gray-900 text-lg leading-tight group-hover:text-pink-600 transition-colors line-clamp-2"
                        style={{ '--hover-color': groupColor } as React.CSSProperties}
                      >
                        {isConcertOrTheater ? (log.eventName || log.eventType) : (logMembers[0] ? getMemberName(logMembers[0], userProfile.language) : (log.memberNickname || log.eventName || log.eventType))}
                      </h3>
                      <div className="flex items-center space-x-2">
                        <p className="text-xs text-gray-400 font-bold">
                          {format(new Date(log.date), userProfile.language === 'KR' ? 'yyyy.MM.dd' : 'MMM d, yyyy')}
                        </p>
                        {log.ddayDate && (
                          <>
                            <span className="text-gray-300 text-[10px]">•</span>
                            <Badge variant="outline" className="bg-pink-50 text-pink-600 border-pink-100 text-[9px] font-black px-1.5 py-0 h-4">
                              {(() => {
                                const targetDate = new Date(log.ddayDate);
                                const eventDate = new Date(log.date);
                                const diffTime = eventDate.getTime() - targetDate.getTime();
                                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                const sign = diffDays >= 0 ? '+' : '';
                                return `${log.ddayLabel || t.dday} D${sign}${diffDays === 0 ? '-Day' : diffDays}`;
                              })()}
                            </Badge>
                          </>
                        )}
                        {log.location && (
                          <>
                            <span className="text-gray-300 text-[10px]">•</span>
                            <p className="text-xs text-gray-400 font-medium truncate max-w-[150px]">{log.location}</p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className={cn(
                        "flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm",
                        EVENT_COLORS[log.eventType] || 'bg-gray-100 text-gray-600'
                      )}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>
                          {getTranslatedEventType(log.eventType, userProfile.language)}
                        </span>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-pink-500 hover:text-pink-600 hover:bg-pink-50 rounded-full text-xs font-black h-9 px-4 transition-colors active:scale-95 transform-gpu"
                        style={{ color: groupColor }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isConcertOrTheater) {
                            toggleExpand(e, log.id);
                          } else {
                            handleCardClick(log, isConcertOrTheater);
                          }
                        }}
                      >
                        {isConcertOrTheater && expandedLogs[log.id] ? (userProfile.language === 'KR' ? '접기' : userProfile.language === 'JP' ? '閉じる' : 'Close') : t.viewDetail}
                      </Button>
                    </div>
                  </div>
                  
                  {isConcertOrTheater && expandedLogs[log.id] && (
                    <div className="px-5 pb-5 pt-0 animate-in slide-in-from-top-2 duration-300">
                      <div className="pt-4 border-t border-gray-100">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                          {log.content}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <Card className="w-full max-w-sm bg-white rounded-[32px] overflow-hidden shadow-2xl relative">
            <button 
              onClick={closeGuide}
              className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors z-10"
            >
              <CloseIcon className="w-6 h-6 text-gray-400" />
            </button>
            <CardContent className="p-8 space-y-6 max-h-[80vh] overflow-y-auto">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-pink-500" />
                </div>
                <h2 className="text-2xl font-black text-gray-900 tracking-tight">{t.guideTitle}</h2>
              </div>

              <div className="space-y-6 text-sm text-gray-600 leading-relaxed">
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 rounded-full bg-pink-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</div>
                    <p className="font-bold text-gray-900">{t.guideStep1}</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 rounded-full bg-pink-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</div>
                    <p className="font-bold text-gray-900">{t.guideStep2}</p>
                  </div>
                </div>

                <div className="p-4 bg-pink-50/50 rounded-2xl space-y-2 border border-pink-100">
                  <p className="font-black text-pink-600 text-xs uppercase tracking-wider">{t.guideConcertTitle}</p>
                  <p className="whitespace-pre-line text-xs font-medium">{t.guideConcertContent}</p>
                </div>

                <div className="p-4 bg-blue-50/50 rounded-2xl space-y-2 border border-blue-100">
                  <p className="font-black text-blue-600 text-xs uppercase tracking-wider">{t.guideOnlineTitle}</p>
                  <p className="whitespace-pre-line text-xs font-medium">{t.guideOnlineContent}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl space-y-2 border border-gray-100">
                  <p className="font-black text-gray-600 text-xs uppercase tracking-wider">{t.guideEditTitle}</p>
                  <p className="whitespace-pre-line text-xs font-medium">{t.guideEditContent}</p>
                </div>
              </div>

              <Button 
                onClick={closeGuide}
                className="w-full h-14 bg-pink-500 hover:bg-pink-600 text-white font-bold rounded-2xl shadow-lg shadow-pink-100 transition-all active:scale-95 text-lg"
                style={{ backgroundColor: groupColor }}
              >
                {t.cancel}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={!!deleteLogId} onOpenChange={() => setDeleteLogId(null)}>
        <DialogContent className="w-[90vw] max-w-[400px] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-900">{t.deleteReview}</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
            {t.deleteReviewConfirm}
          </div>
          <div className="flex space-x-3 mt-2">
            <Button variant="outline" className="flex-1 rounded-xl py-6" onClick={() => setDeleteLogId(null)}>
              {t.cancel}
            </Button>
            <Button variant="destructive" className="flex-1 rounded-xl py-6 font-bold" onClick={() => {
              if (deleteLogId) deleteLog(deleteLogId);
              setDeleteLogId(null);
            }}>
              {t.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editingLog} onOpenChange={() => setEditingLog(null)}>
        <DialogContent className="w-[90vw] max-w-[500px] rounded-3xl p-6 overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-gray-900">{t.editReview || '후기 수정'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="text-sm font-bold text-gray-700">{t.reviewContent}</Label>
              <Textarea 
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder={t.placeholderContent}
                className="min-h-[200px] rounded-2xl border-gray-100 focus-visible:ring-pink-500"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-bold text-gray-700">{t.photoAttach}</Label>
              <div className="flex items-center space-x-4">
                {editImageUrl ? (
                  <div className="relative inline-block rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                    <img src={editImageUrl} alt="Preview" className="h-32 w-32 object-cover" />
                    <button
                      type="button"
                      onClick={() => setEditImageUrl('')}
                      className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-32 h-32 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-pink-300 hover:text-pink-500 transition-all bg-gray-50/50"
                  >
                    <ImagePlus className="w-8 h-8 mb-2" />
                    <span className="text-xs font-bold">{t.photoAttach}</span>
                  </button>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-gray-100">
              <div className="flex items-center space-x-2">
                <HandHeart className="w-4 h-4 text-pink-500" />
                <Label className="text-sm font-bold text-gray-700">{t.setDday}</Label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="editDdayLabel" className="text-xs text-gray-500">{t.ddayLabel}</Label>
                  <Input 
                    id="editDdayLabel" 
                    value={editDdayLabel}
                    onChange={(e) => setEditDdayLabel(e.target.value)}
                    placeholder="예: 데뷔일"
                    className="border-gray-100 rounded-xl h-10 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editDdayDate" className="text-xs text-gray-500">{t.date}</Label>
                  <Input 
                    id="editDdayDate" 
                    type="date"
                    value={editDdayDate}
                    onChange={(e) => setEditDdayDate(e.target.value)}
                    className="border-gray-100 rounded-xl h-10 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex space-x-3 mt-4">
            <Button variant="outline" className="flex-1 rounded-2xl py-6 font-bold" onClick={() => setEditingLog(null)}>
              {t.cancel}
            </Button>
            <Button 
              className="flex-1 rounded-2xl py-6 font-bold text-white shadow-lg shadow-pink-100" 
              style={{ backgroundColor: groupColor }}
              onClick={handleSaveEdit}
            >
              {t.save || '저장'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Cropper for Edit */}
      {cropImageSrc && (
        <ImageCropper
          imageSrc={cropImageSrc}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropImageSrc(null)}
        />
      )}
    </div>
  );
}
