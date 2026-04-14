import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useStore, LogEntry } from '../store';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { ArrowLeft, Edit2, Mic2, Calendar, ImagePlus, Trash2, Share2, Music, Ticket, Laptop, HandHeart, Star, User, Cake, Plus } from 'lucide-react';
import { cn, formatGeneration, getMemberName, getTranslatedEventType, getTranslatedGroupName } from '../lib/utils';
import { GROUPS, TEAMS, GENERATIONS } from '../lib/constants';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { TRANSLATIONS } from '../components/LanguageSelector';
import { useThemeColor } from '../hooks/useThemeColor';

const EVENT_ICONS: Record<string, React.ElementType> = {
  '온라인': Laptop,
  '오프라인': HandHeart,
  '이벤트': Star,
  '콘서트': Music,
  '극장 공연': Ticket,
};

const EVENT_COLORS: Record<string, string> = {
  '온라인': 'bg-[#AEEEEE] text-teal-900 border-transparent',
  '오프라인': 'bg-[#D3D3D3] text-gray-900 border-transparent',
  '이벤트': 'bg-[#FEF08A] text-yellow-900 border-transparent',
  '콘서트': 'bg-[#F6C1CC] text-theme-900 border-transparent',
  '극장 공연': 'bg-[#CDB4DB] text-purple-900 border-transparent',
};

export default function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const members = useStore(state => state.members);
  const logs = useStore(state => state.logs);
  const updateMember = useStore(state => state.updateMember);
  const deleteMember = useStore(state => state.deleteMember);
  const userProfile = useStore(state => state.userProfile);
  const showToast = useStore(state => state.showToast);
  
  const member = React.useMemo(() => members.find(m => m.id === id), [members, id]);
  const memberLogs = React.useMemo(() => logs.filter(l => l.memberIds?.includes(id || '')), [logs, id]);
  
  const groupColor = useThemeColor();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDdayDialogOpen, setIsDdayDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [ddayYear, setDdayYear] = useState(member?.ddayDate?.split('-')[0] || '');
  const [ddayMonth, setDdayMonth] = useState(member?.ddayDate?.split('-')[1] || '');
  const [ddayDay, setDdayDay] = useState(member?.ddayDate?.split('-')[2] || '');
  const [editData, setEditData] = useState({
    name: member?.name || '',
    group: member?.group || '',
    team: member?.team || '',
    generation: member?.generation || '',
    ddayDate: member?.ddayDate || '',
    birthdate: member?.birthdate || '',
    imageUrl: member?.imageUrl || '',
    ddayLabel: member?.ddayLabel || '',
    ddayFormat: member?.ddayFormat || 'days'
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[userProfile.language];

  if (!member) {
    return <div className="p-8 text-center text-gray-500">{t.memberNotFound}</div>;
  }

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (id) {
      const newDdayDate = (ddayYear && ddayMonth && ddayDay) 
        ? `${ddayYear}-${ddayMonth.padStart(2, '0')}-${ddayDay.padStart(2, '0')}`
        : editData.ddayDate;
      updateMember(id, { ...editData, ddayDate: newDdayDate });
      setIsEditOpen(false);
    }
  };

  const handleDeleteClick = () => {
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (id) {
      deleteMember(id);
      setIsDeleteConfirmOpen(false);
      navigate('/members');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData({ ...editData, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditData({ ...editData, imageUrl: '' });
  };

  const handleShare = async (e: React.MouseEvent, log: LogEntry, title: string) => {
    e.stopPropagation();
    if (navigator.share) {
      try {
        const dateStr = format(new Date(log.date), userProfile.language === 'KR' ? 'yyyy년 M월 d일' : userProfile.language === 'JP' ? 'yyyy年M月d日' : 'MMM d, yyyy');
        await navigator.share({
          title: `Connect48 - ${title} ${t.reviews}`,
          text: `${dateStr} ${title} ${t.reviews}\n\n${log.content || (userProfile.language === 'KR' ? '대화 기록이 있습니다.' : userProfile.language === 'JP' ? '会話記録があります。' : 'There is a chat record.')}`,
        });
      } catch (error) {
        console.log('Error sharing', error);
      }
    } else {
      showToast(t.shareError);
    }
  };

  const handleCardClick = (log: LogEntry) => {
    navigate(`/chat/${log.id}`);
  };

  const memberGroupColor = GROUPS.find(g => g.name === member.group)?.color || '#f390b0';
  const teamColor = TEAMS[member.group]?.find(t => t.id === member.team)?.color || '#f390b0';

  const ddayLabel = member.ddayLabel || userProfile.ddayLabel || t.dday;
  const ddayFormatType = member.ddayFormat || userProfile.ddayFormat || 'days';

  const ddayValue = member.ddayDate ? (() => {
    const start = new Date(member.ddayDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (ddayFormatType === 'date') {
      return format(start, userProfile.language === 'KR' ? 'yyyy.MM.dd' : userProfile.language === 'JP' ? 'yyyy.MM.dd' : 'MMM d, yyyy');
    }
    return `D+${diffDays}`;
  })() : null;

  return (
    <div className="flex flex-col h-full bg-gray-50 overflow-y-auto scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
      {/* Header & Cover */}
      <div className="relative pt-12 pb-6 px-4" style={{ background: `linear-gradient(to bottom, ${groupColor}30, ${groupColor}05)` }}>
        <button 
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 p-2 bg-white/50 backdrop-blur-sm rounded-full hover:bg-white/80 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-800" />
        </button>
        <div className="absolute top-4 right-4 font-bold text-gray-800">
          {t.myFavMember}
        </div>
        
        <div className="flex flex-col items-center mt-4">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center overflow-hidden border-4 border-white shadow-md">
              {member.imageUrl ? (
                <img src={member.imageUrl} alt={getMemberName(member, userProfile.language)} className="w-full h-full object-cover" />
              ) : (
                <Mic2 className="w-10 h-10 text-theme-300" />
              )}
            </div>
            
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
              <DialogTrigger asChild>
                <button className="absolute bottom-0 right-0 p-2 bg-white rounded-full shadow-md border border-gray-100 text-gray-600 hover:text-theme-500 transition-colors">
                  <Edit2 className="w-4 h-4" />
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] w-[90vw] rounded-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{t.editProfile}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpdate} className="space-y-4 mt-4">
                  <div className="flex justify-center mb-6">
                    <div className="relative">
                      <div 
                        className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-300 hover:border-theme-400"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {editData.imageUrl ? (
                          <img src={editData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <ImagePlus className="w-6 h-6 text-gray-400" />
                        )}
                      </div>
                      {editData.imageUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-sm hover:bg-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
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
                  <div className="space-y-2">
                    <Label>{t.name}</Label>
                    <Input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>{t.group}</Label>
                    <Select value={editData.group} onValueChange={(val) => setEditData({...editData, group: val, team: '', generation: ''})}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.placeholderGroup} />
                      </SelectTrigger>
                      <SelectContent>
                        {GROUPS.map(g => (
                          <SelectItem key={g.name} value={g.name}>
                            <div className="flex items-center">
                              <Badge variant="secondary" className="text-white border-none" style={{ backgroundColor: g.color }}>{getTranslatedGroupName(g.name, userProfile.language)}</Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t.team}</Label>
                    <Select value={editData.team} onValueChange={(val) => setEditData({...editData, team: val})} disabled={!editData.group}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.placeholderTeam}>
                          {editData.team ? getTranslatedEventType(`TEAM_${editData.team}`, userProfile.language) : undefined}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {editData.group && TEAMS[editData.group]?.map(team => {
                          const teamLabel = getTranslatedEventType(`TEAM_${team.id}`, userProfile.language);
                          return (
                            <SelectItem key={team.id} value={team.id}>
                              <div className="flex items-center">
                                <div className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: team.color }} />
                                {teamLabel}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t.generation}</Label>
                    <Select value={editData.generation} onValueChange={(val) => setEditData({...editData, generation: val})} disabled={!editData.group}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.placeholderGeneration}>
                          {editData.generation ? formatGeneration(editData.generation, userProfile.language) : undefined}
                        </SelectValue>
                      </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      {editData.group && GENERATIONS[editData.group]?.map(gen => (
                        <SelectItem key={gen} value={gen}>
                          {formatGeneration(gen, userProfile.language)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t.ddayDate}</Label>
                    <div className="grid grid-cols-3 gap-2">
                      <Input 
                        placeholder="YYYY" 
                        value={ddayYear} 
                        onChange={e => setDdayYear(e.target.value)} 
                        className="rounded-xl h-12"
                      />
                      <Input 
                        placeholder="MM" 
                        value={ddayMonth} 
                        onChange={e => setDdayMonth(e.target.value)} 
                        className="rounded-xl h-12"
                      />
                      <Input 
                        placeholder="DD" 
                        value={ddayDay} 
                        onChange={e => setDdayDay(e.target.value)} 
                        className="rounded-xl h-12"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center">
                      <Cake className="w-3 h-3 mr-1 text-pink-400" /> 멤버 생일
                    </Label>
                    <Input type="date" value={editData.birthdate} onChange={e => setEditData({...editData, birthdate: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t.ddayLabel}</Label>
                      <Input 
                        value={editData.ddayLabel} 
                        onChange={e => setEditData({...editData, ddayLabel: e.target.value})}
                        placeholder={t.dday}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t.ddayFormat}</Label>
                      <Select 
                        value={editData.ddayFormat} 
                        onValueChange={(value: 'days' | 'date') => setEditData({ ...editData, ddayFormat: value })}
                      >
                        <SelectTrigger className="w-full rounded-xl border-gray-200 h-11">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="days">{t.ddayFormatDays}</SelectItem>
                          <SelectItem value="date">{t.ddayFormatDate}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex space-x-2 pt-4">
                    <Button type="button" variant="destructive" className="flex-1" onClick={handleDeleteClick}>
                      <Trash2 className="w-4 h-4 mr-2" /> {t.delete}
                    </Button>
                    <Button type="submit" className="flex-2 text-white" style={{ backgroundColor: groupColor }}>
                      {t.save}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
              <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-2xl p-6">
                <DialogHeader>
                  <DialogTitle className="text-center text-xl">{t.deleteMember}</DialogTitle>
                </DialogHeader>
                <div className="py-4 text-center text-gray-600">
                  <p className="font-medium text-gray-900 mb-2">{t.deleteConfirmTitle}</p>
                  <p className="text-sm">{t.deleteConfirmDesc}</p>
                </div>
                <div className="flex space-x-3 mt-2">
                  <Button 
                    variant="outline" 
                    className="flex-1 rounded-xl border-gray-200"
                    onClick={() => setIsDeleteConfirmOpen(false)}
                  >
                    {t.cancel}
                  </Button>
                  <Button 
                    variant="destructive" 
                    className="flex-1 rounded-xl bg-red-500 hover:bg-red-600"
                    onClick={confirmDelete}
                  >
                    {t.delete}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 mt-3">{getMemberName(member, userProfile.language)}</h2>
          <div className="flex items-center space-x-2 mt-2 flex-wrap justify-center gap-y-2">
            <Badge variant="secondary" className="text-white border-none" style={{ backgroundColor: memberGroupColor }}>{getTranslatedGroupName(member.group, userProfile.language)}</Badge>
            {member.team && (
              <Badge variant="outline" className="text-white border-none" style={{ backgroundColor: teamColor }}>
                {getTranslatedEventType(`TEAM_${member.team}`, userProfile.language)}
              </Badge>
            )}
            {member.generation && (
              <Badge variant="outline" className="bg-white/60 text-gray-700 border-gray-200">
                {formatGeneration(member.generation, userProfile.language)}
              </Badge>
            )}
          </div>
          <div className="flex flex-col items-center mt-3 space-y-2">
            {member.birthdate && (
              <div className="flex items-center space-x-2 bg-pink-50/50 px-3 py-1 rounded-full border border-pink-100/50">
                <Cake className="w-3.5 h-3.5 text-pink-500" />
                <span className="text-sm font-medium text-pink-700">
                  {format(new Date(member.birthdate), userProfile.language === 'KR' ? 'M월 d일' : userProfile.language === 'JP' ? 'M月d日' : 'MMM d')}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prominent D-Day Display */}
      <div className="px-4 -mt-4 relative z-10">
        <Card className="border-none shadow-lg bg-white rounded-2xl overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: `${groupColor}15` }}>
                  <Calendar className="w-4 h-4" style={{ color: groupColor }} />
                </div>
                <h3 className="font-bold text-gray-900">{t.ddayProminentTitle}</h3>
              </div>
              <Dialog open={isDdayDialogOpen} onOpenChange={setIsDdayDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-gray-400 hover:text-theme-500 h-8 px-2">
                    <Edit2 className="w-3.5 h-3.5 mr-1" />
                    {t.add}
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle>{t.setDday}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>{t.ddayDate}</Label>
                      <div className="grid grid-cols-3 gap-2">
                        <Input 
                          placeholder="YYYY" 
                          value={ddayYear} 
                          onChange={e => setDdayYear(e.target.value)} 
                          className="rounded-xl h-12"
                        />
                        <Input 
                          placeholder="MM" 
                          value={ddayMonth} 
                          onChange={e => setDdayMonth(e.target.value)} 
                          className="rounded-xl h-12"
                        />
                        <Input 
                          placeholder="DD" 
                          value={ddayDay} 
                          onChange={e => setDdayDay(e.target.value)} 
                          className="rounded-xl h-12"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>{t.ddayLabel}</Label>
                      <Input 
                        value={editData.ddayLabel} 
                        onChange={e => setEditData({...editData, ddayLabel: e.target.value})}
                        placeholder={t.dday}
                        className="rounded-xl h-12"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t.ddayFormat}</Label>
                      <Select 
                        value={editData.ddayFormat} 
                        onValueChange={(value: 'days' | 'date') => setEditData({ ...editData, ddayFormat: value })}
                      >
                        <SelectTrigger className="w-full rounded-xl border-gray-200 h-12">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="days">{t.ddayFormatDays}</SelectItem>
                          <SelectItem value="date">{t.ddayFormatDate}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      className="w-full text-white rounded-xl h-12 font-bold mt-2" 
                      style={{ backgroundColor: groupColor }}
                      onClick={() => {
                        if (id) {
                          const newDdayDate = (ddayYear && ddayMonth && ddayDay) 
                            ? `${ddayYear}-${ddayMonth.padStart(2, '0')}-${ddayDay.padStart(2, '0')}`
                            : editData.ddayDate;
                          updateMember(id, {
                            ddayDate: newDdayDate,
                            ddayLabel: editData.ddayLabel,
                            ddayFormat: editData.ddayFormat
                          });
                          setIsDdayDialogOpen(false);
                        }
                      }}
                    >
                      {t.save}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {member.ddayDate ? (
              <div className="flex flex-col items-center py-2">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{ddayLabel}</span>
                <div className="text-4xl font-black tracking-tighter" style={{ color: groupColor }}>
                  {ddayValue}
                </div>
                {member.ddayFormat === 'days' && (
                  <p className="text-xs text-gray-400 mt-2">
                    {format(new Date(member.ddayDate), userProfile.language === 'KR' ? 'yyyy년 M월 d일부터' : userProfile.language === 'JP' ? 'yyyy年M月d日から' : 'Since MMM d, yyyy')}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
                <p className="text-sm text-gray-400 mb-3">{t.placeholderDday}</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="rounded-full px-6 border-gray-200"
                  onClick={() => setIsDdayDialogOpen(true)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  {t.setDday}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* History */}
      <div className="flex-1 p-4">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center">
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs mr-2" style={{ backgroundColor: `${groupColor}20`, color: groupColor }}>
            {memberLogs.length}
          </span>
          {t.togetherHistory}
        </h3>
        
        <div className="space-y-4 pb-20">
          {memberLogs.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-sm bg-white rounded-xl border border-dashed border-gray-200">
              {t.noHistory}
            </div>
          ) : (
            memberLogs.map(log => {
              const Icon = EVENT_ICONS[log.eventType] || Ticket;
              const isGroup2 = ['온라인', '오프라인'].includes(log.eventType);
              
              const memberName = getMemberName(member, userProfile.language);
              let title = log.eventName || log.memberNickname || memberName;
              let subtitle = log.sessionInfo || log.location || '';
              
              const typeLabel = log.eventType === '온라인' ? t.online : 
                               log.eventType === '오프라인' ? t.offline : 
                               log.eventType === '이벤트' ? t.event : 
                               log.eventType === '콘서트' ? t.concert : 
                               log.eventType === '극장 공연' ? t.theater : log.eventType;
              
              return (
                <Card 
                  key={log.id} 
                  className={cn(
                    "border-none shadow-sm overflow-hidden",
                    isGroup2 && "cursor-pointer hover:border-theme-200 hover:shadow-md transition-all"
                  )}
                  onClick={() => handleCardClick(log)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center space-x-2">
                        <Badge className={cn("border-none shadow-none font-normal", EVENT_COLORS[log.eventType])}>
                          <Icon className="w-3 h-3 mr-1" />
                          {getTranslatedEventType(log.eventType, userProfile.language)}
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {format(new Date(log.date), 'yyyy.MM.dd')}
                        </span>
                      </div>
                      <button 
                        onClick={(e) => handleShare(e, log, title)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label={t.shareRecord}
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                    {title !== memberName && (
                      <h4 className="font-bold text-gray-900 mt-1 mb-1">{title}</h4>
                    )}
                    {subtitle && <p className="text-xs text-gray-500 mb-2">{subtitle}</p>}
                    
                    {log.content && (
                      <p className="text-sm text-gray-700 line-clamp-3">{log.content}</p>
                    )}
                    {isGroup2 && (
                      <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600 flex items-center justify-between border border-gray-100 mt-2">
                        <span>{log.chatMessages?.length || 0}{t.chatCount}</span>
                        <span className="text-theme-500 font-medium text-xs">{t.viewDetailArrow} &rarr;</span>
                      </div>
                    )}
                    {log.imageUrl && (
                      <div className="mt-3 rounded-xl overflow-hidden border border-gray-100">
                        <img src={log.imageUrl} alt="Event" className="w-full h-32 object-cover" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
