import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useStore } from '../store';
import { format } from 'date-fns';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { User, Edit2, ImagePlus, Heart, Ticket, Music, MessageCircle, MapPin, Laptop, HandHeart, Star, Trash2, LogOut, Plus, Shield, ShieldOff, X, Cake, Download, Share, PlusSquare, MoreVertical } from 'lucide-react';
import { LanguageSelector, TRANSLATIONS } from '../components/LanguageSelector';
import { ImageCropper } from '../components/ImageCropper';
import { useThemeColor } from '../hooks/useThemeColor';
import { GROUPS, TEAMS, GENERATIONS, PRESET_MEMBERS } from '../lib/constants';
import { getMemberName, formatGeneration } from '../lib/utils';
import { Badge } from '../components/ui/badge';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { userProfile, updateUserProfile, logs, logout, members, deleteMember, updateMember } = useStore();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isReviewUsageOpen, setIsReviewUsageOpen] = useState(false);
  const [isAppInstallGuideOpen, setIsAppInstallGuideOpen] = useState(false);
  const [isAdminUsageOpen, setIsAdminUsageOpen] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [lastClickTime, setLastClickTime] = useState(0);
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);
  const [adminView, setAdminView] = useState<'add' | 'delete' | 'move'>('add');
  const [pendingMoves, setPendingMoves] = useState<Record<string, { group: string, team: string, generation: string }>>({});
  
  // New member form state
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [team, setTeam] = useState('');
  const [generation, setGeneration] = useState('');
  const [ddayYear, setDdayYear] = useState('');
  const [ddayMonth, setDdayMonth] = useState('');
  const [ddayDay, setDdayDay] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

  const t = TRANSLATIONS[userProfile.language];
  
  const { addMember, customMembers } = useStore();
  const groupColor = useThemeColor();
  const [editData, setEditData] = useState({
    name: userProfile.name,
    bio: userProfile.bio,
    imageUrl: userProfile.imageUrl || '',
    selectedGroup: userProfile.selectedGroup || '',
    ddayLabel: userProfile.ddayLabel || '',
    ddayFormat: userProfile.ddayFormat || 'days'
  });

  const previewGroupColor = GROUPS.find(g => g.name === editData.selectedGroup)?.color || groupColor;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoClick = () => {
    const now = Date.now();
    if (now - lastClickTime < 500) {
      const newCount = clickCount + 1;
      if (newCount >= 2) {
        updateUserProfile({ isAdmin: true });
        setIsAdminDialogOpen(true);
        setClickCount(0);
        useStore.getState().showToast(t.adminMode);
      } else {
        setClickCount(newCount);
      }
    } else {
      setClickCount(1);
    }
    setLastClickTime(now);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !group) return;
    
    addMember({
      name,
      group,
      team,
      generation,
      imageUrl,
      ddayDate: (ddayYear && ddayMonth && ddayDay) 
        ? `${ddayYear}-${ddayMonth.padStart(2, '0')}-${ddayDay.padStart(2, '0')}`
        : new Date().toISOString().split('T')[0],
      birthdate: birthdate || '2000-01-01',
    });
    
    // Reset form and close
    setName('');
    setGroup('');
    setTeam('');
    setGeneration('');
    setDdayYear('');
    setDdayMonth('');
    setDdayDay('');
    setBirthdate('');
    setImageUrl('');
    setIsAdminDialogOpen(false);
    updateUserProfile({ isAdmin: false });
    useStore.getState().showToast(t.saveSuccess);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setIsEditOpen(false);
    setTimeout(() => {
      updateUserProfile(editData);
    }, 50);
  };

  const handleLogout = () => {
    setIsLogoutDialogOpen(true);
  };

  const confirmLogout = () => {
    logout();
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
    setEditData({ ...editData, imageUrl: croppedUrl });
    setCropImageSrc(null);
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditData({ ...editData, imageUrl: '' });
  };

  // Calculate stats
  const stats = {
    total: logs.length,
  };

  const getFavLabel = (index: number, total: number, lang: string) => {
    if (total === 1) {
      return lang === 'KR' ? '최애' : lang === 'JP' ? '推し' : 'Favorite';
    }
    if (lang === 'KR') return `${index + 1}최애`;
    if (lang === 'JP') return `${index + 1}推し`;
    return `${index + 1}${index === 0 ? 'st' : index === 1 ? 'nd' : index === 2 ? 'rd' : 'th'} Fav`;
  };

  const calculateDday = (dateString: string, formatType: string) => {
    if (!dateString) return '';
    const start = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (formatType === 'date') {
      return format(start, userProfile.language === 'KR' ? 'yyyy.MM.dd' : userProfile.language === 'JP' ? 'yyyy.MM.dd' : 'MMM d, yyyy');
    }
    return `D+${diffDays}`;
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="px-4 py-4 bg-white border-b border-gray-100 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-lg font-bold text-gray-900" style={{ color: groupColor }}>{t.myPage}</h1>
        <div className="flex items-center space-x-1">
          {userProfile.isAdmin && (
            <button 
              onClick={() => updateUserProfile({ isAdmin: false })}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-theme-500"
              title={t.adminExit}
            >
              <ShieldOff className="w-5 h-5" />
            </button>
          )}
          <LanguageSelector />
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600 hover:text-red-500"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        {/* Profile Section */}
        <div className="bg-white p-6 border-b border-gray-100">
          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden border-4 border-white shadow-sm" style={{ backgroundColor: `${groupColor}10` }}>
                {userProfile.imageUrl ? (
                  <img src={userProfile.imageUrl} alt={userProfile.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-10 h-10" style={{ color: groupColor }} />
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
                    <DialogTitle>{t.save}</DialogTitle>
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
                      <Label>{t.nickname}</Label>
                      <Input value={editData.name} onChange={e => setEditData({...editData, name: e.target.value})} required />
                    </div>
                    <div className="space-y-2">
                      <Label>{t.groupSelect}</Label>
                      <Select 
                        value={editData.selectedGroup} 
                        onValueChange={(value) => setEditData({ ...editData, selectedGroup: value })}
                      >
                        <SelectTrigger className="w-full rounded-xl border-gray-200 h-11">
                          <SelectValue placeholder={t.placeholderGroup} />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {GROUPS.map((group) => (
                            <SelectItem key={group.name} value={group.name} className="rounded-lg">
                              {group.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t.bio}</Label>
                      <Textarea 
                        value={editData.bio} 
                        onChange={e => setEditData({...editData, bio: e.target.value})}
                        className="resize-none"
                        rows={3}
                      />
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
                    <Button type="submit" className="w-full text-white mt-4" style={{ backgroundColor: previewGroupColor }}>
                      {t.save}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            
            <h2 className="text-xl font-bold text-gray-900 mt-4">{userProfile.name}</h2>
            <p className="text-sm text-gray-500 mt-1 text-center max-w-[80%]">{userProfile.bio || t.bioPlaceholder}</p>
          </div>
        </div>

        {/* Stats Section */}
        <div className="p-4 space-y-4">
          <h3 className="font-bold text-gray-800 ml-1">{t.stats}</h3>
          
          <div className="grid grid-cols-1 gap-3">
            <Card className="border-none text-white shadow-md" style={{ background: `linear-gradient(to bottom right, ${groupColor}, ${groupColor}cc)` }}>
              <CardContent className="p-4 flex flex-row items-center justify-center h-24">
                <div className="flex flex-col items-center">
                  <span className="text-3xl font-black">{stats.total}</span>
                  <span className="text-[10px] font-bold uppercase opacity-80 tracking-wider">{t.total}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* My Favorites Section */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="font-bold text-gray-800">{t.myFavMember}</h3>
              <button 
                onClick={() => navigate('/members')}
                className="text-xs font-bold flex items-center transition-colors"
                style={{ color: groupColor }}
              >
                <Plus className="w-3 h-3 mr-0.5" /> {t.add}
              </button>
            </div>
            
            <div className="space-y-3">
              {members.map((member, index) => {
                const ddayValue = calculateDday(member.ddayDate, member.ddayFormat || userProfile.ddayFormat || 'days');
                const label = getFavLabel(index, members.length, userProfile.language);
                return (
                  <div key={member.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 border-2 border-white shadow-sm">
                        {member.imageUrl ? (
                          <img src={member.imageUrl} alt={getMemberName(member, userProfile.language)} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-theme-50 text-theme-300">
                            <User className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-[10px] font-black mb-0.5" style={{ color: groupColor }}>{label}</div>
                        <div className="font-bold text-gray-900 text-sm">{getMemberName(member, userProfile.language)}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-gray-800">{ddayValue}</div>
                      <div className="text-[10px] text-gray-400 font-bold">{member.ddayLabel || userProfile.ddayLabel || t.dday}</div>
                    </div>
                  </div>
                );
              })}
              {members.length === 0 && (
                <div className="text-center py-8 bg-white rounded-2xl border border-gray-100 border-dashed">
                  <p className="text-sm text-gray-400">{t.noMembers}</p>
                </div>
              )}
            </div>
          </div>

          {/* Usage Categories */}
          <div className="mt-10 space-y-2 pb-10">
            <button 
              onClick={() => setIsAppInstallGuideOpen(true)}
              className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-50 rounded-xl text-blue-500">
                  <Download className="w-5 h-5" />
                </div>
                <span className="font-bold text-gray-700">{t.appInstallGuide}</span>
              </div>
            </button>
            <button 
              onClick={() => setIsReviewUsageOpen(true)}
              className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-50 rounded-xl text-green-500">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <span className="font-bold text-gray-700">{t.reviewUsage}</span>
              </div>
            </button>
            <button 
              onClick={() => setIsAdminUsageOpen(true)}
              className="w-full flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-50 rounded-xl text-purple-500">
                  <Shield className="w-5 h-5" />
                </div>
                <span className="font-bold text-gray-700">{t.adminUsage}</span>
              </div>
            </button>
            <div className="flex justify-center pt-2">
              <button 
                onClick={handleLogoClick}
                className="text-[10px] font-black tracking-widest opacity-40 hover:opacity-100 transition-opacity cursor-pointer px-3 py-1 bg-white/50 rounded-md"
                style={{ color: groupColor }}
              >
                CONNECT48
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Member Add Dialog */}
      <Dialog open={isAdminDialogOpen} onOpenChange={(open) => {
        setIsAdminDialogOpen(open);
        if (!open) {
          updateUserProfile({ isAdmin: false });
        }
      }}>
        <DialogContent className="sm:max-w-[425px] w-[90vw] rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="flex flex-row items-center justify-between">
            <DialogTitle>관리자 모드</DialogTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { updateUserProfile({ isAdmin: false }); setIsAdminDialogOpen(false); }}>일반 모드</Button>
              <Button variant={adminView === 'add' ? 'default' : 'outline'} size="sm" onClick={() => setAdminView('add')}>추가</Button>
              <Button variant={adminView === 'delete' ? 'default' : 'outline'} size="sm" onClick={() => setAdminView('delete')}>삭제</Button>
              <Button variant={adminView === 'move' ? 'default' : 'outline'} size="sm" onClick={() => setAdminView('move')}>이동</Button>
            </div>
          </DialogHeader>
          {adminView === 'add' ? (
            <form onSubmit={handleAddMember} className="space-y-4 mt-4">
              <div className="flex justify-center mb-4">
                <div className="relative">
                  <div 
                    className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-300 hover:border-theme-400"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {imageUrl ? (
                      <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-gray-400" />
                    )}
                  </div>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setImageUrl(''); }}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-sm hover:bg-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => setCropImageSrc(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                      e.target.value = '';
                    }} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t.group}</Label>
                <Select value={group} onValueChange={(val) => { setGroup(val); setTeam(''); setGeneration(''); setName(''); }}>
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder={t.placeholderGroup} />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {GROUPS.map(g => (
                      <SelectItem key={g.name} value={g.name}>
                        <div className="flex items-center">
                          <Badge variant="secondary" className="text-white border-none" style={{ backgroundColor: g.color }}>{g.name}</Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.team} {t.optional}</Label>
                <Select value={team} onValueChange={(val) => { setTeam(val); setGeneration(''); setName(''); }} disabled={!group}>
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder={t.placeholderTeam}>
                      {team ? (t as any)[`TEAM_${team}`] || team : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {group && TEAMS[group]?.map(team => {
                      const teamLabel = (t as any)[`TEAM_${team.id}`] || team.id;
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
                <Label>{t.generation} {t.optional}</Label>
                <Select value={generation} onValueChange={(val) => { setGeneration(val); setName(''); }} disabled={!group}>
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder={t.placeholderGeneration}>
                      {generation ? formatGeneration(generation, userProfile.language) : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px] rounded-xl">
                    {group && GENERATIONS[group]
                      ?.filter(gen => 
                        [...PRESET_MEMBERS, ...customMembers].some(m => 
                          m.group === group && 
                          (!team || m.team === team) && 
                          m.generation === gen
                        )
                      )
                      .map(gen => (
                        <SelectItem key={gen} value={gen}>
                          {formatGeneration(gen, userProfile.language)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.name}</Label>
                <Select value={name} onValueChange={(val) => {
                  setName(val);
                  const preset = PRESET_MEMBERS.find(m => m.name === val && m.group === group);
                  const custom = customMembers.find(m => m.name === val && m.group === group);
                  if (preset?.birthdate) setBirthdate(preset.birthdate);
                  else if (custom?.birthdate) setBirthdate(custom.birthdate);
                }} disabled={!group}>
                  <SelectTrigger className="rounded-xl h-12">
                    <SelectValue placeholder={t.placeholderName} />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px] rounded-xl">
                    {group && [...PRESET_MEMBERS, ...customMembers]
                      .filter(m => m.group === group && (!team || m.team === team) && (!generation || m.generation === generation))
                      .map((m, i) => (
                        <SelectItem key={`${m.name}-${i}`} value={m.name}>
                          {getMemberName(m, userProfile.language)}
                        </SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center">
                  <Cake className="w-3 h-3 mr-1 text-pink-400" /> {t.memberBirthday}
                </Label>
                <Input type="date" value={birthdate} onChange={e => setBirthdate(e.target.value)} className="rounded-xl h-12" />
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
              <Button type="submit" className="w-full text-white mt-4" style={{ backgroundColor: groupColor }}>
                {t.register}
              </Button>
            </form>
          ) : adminView === 'delete' ? (
            <div className="space-y-2 mt-4">
              {members.map(m => (
                <div key={m.id} className="flex justify-between items-center p-2 border rounded-lg">
                  <span>{getMemberName(m, userProfile.language)}</span>
                  <Button variant="destructive" size="sm" onClick={() => deleteMember(m.id)}>삭제</Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-6 mt-4">
              {GROUPS.map(g => {
                const groupMembers = members.filter(m => m.group === g.name && m.team === '연구생');
                if (groupMembers.length === 0) return null;
                return (
                  <div key={g.name} className="space-y-2">
                    <h4 className="font-bold text-sm text-gray-500">{g.name}</h4>
                    {groupMembers.map(m => (
                      <div key={m.id} className="p-3 border rounded-lg space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="font-bold">{getMemberName(m, userProfile.language)}</div>
                          <Button 
                            size="sm" 
                            onClick={() => {
                              const move = pendingMoves[m.id];
                              if (move) {
                                updateMember(m.id, move);
                                setPendingMoves(prev => {
                                  const next = { ...prev };
                                  delete next[m.id];
                                  return next;
                                });
                              }
                            }}
                            disabled={!pendingMoves[m.id]}
                          >
                            {t.move}
                          </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <Select 
                            value={pendingMoves[m.id]?.group || m.group} 
                            onValueChange={(val) => setPendingMoves(prev => ({ ...prev, [m.id]: { group: val, team: '', generation: prev[m.id]?.generation || m.generation } }))}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder={t.placeholderGroup} />
                            </SelectTrigger>
                            <SelectContent>
                              {GROUPS.map(g => <SelectItem key={g.name} value={g.name}>{g.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <Select 
                            value={pendingMoves[m.id]?.team || m.team} 
                            onValueChange={(val) => setPendingMoves(prev => ({ ...prev, [m.id]: { group: prev[m.id]?.group || m.group, team: val, generation: prev[m.id]?.generation || m.generation } }))}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder={t.placeholderTeam} />
                            </SelectTrigger>
                            <SelectContent>
                              {TEAMS[pendingMoves[m.id]?.group || m.group]?.map(team => (
                                <SelectItem key={team.id} value={team.id}>
                                  {(t as any)[`TEAM_${team.id}`] || team.id}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select 
                            value={pendingMoves[m.id]?.generation || m.generation} 
                            onValueChange={(val) => setPendingMoves(prev => ({ ...prev, [m.id]: { group: prev[m.id]?.group || m.group, team: prev[m.id]?.team || m.team, generation: val } }))}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder={t.placeholderGeneration} />
                            </SelectTrigger>
                            <SelectContent>
                              {GENERATIONS[pendingMoves[m.id]?.group || m.group]?.map(gen => <SelectItem key={gen} value={gen}>{formatGeneration(gen, userProfile.language)}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Usage Modals */}
      <Dialog open={isReviewUsageOpen} onOpenChange={setIsReviewUsageOpen}>
        <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-3xl p-0 overflow-hidden border-none">
          <div className="bg-white p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900">{t.reviewUsage}</h3>
              <button onClick={() => setIsReviewUsageOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-4 text-gray-600 leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
              <div className="space-y-6">
                <div>
                  <h4 className="font-bold text-gray-900 mb-2 flex items-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 mr-2" />
                    {t.guideConcertTitle}
                  </h4>
                  <p className="text-xs whitespace-pre-line bg-gray-50 p-3 rounded-xl">{t.guideConcertContent}</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-2 flex items-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 mr-2" />
                    {t.guideOnlineTitle}
                  </h4>
                  <p className="text-xs whitespace-pre-line bg-gray-50 p-3 rounded-xl">{t.guideOnlineContent}</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-2 flex items-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 mr-2" />
                    {t.guideEditTitle}
                  </h4>
                  <p className="text-xs whitespace-pre-line bg-gray-50 p-3 rounded-xl">{t.guideEditContent}</p>
                </div>
              </div>
            </div>
            <Button 
              className="w-full mt-8 h-14 rounded-2xl text-white font-bold" 
              style={{ backgroundColor: groupColor }}
              onClick={() => setIsReviewUsageOpen(false)}
            >
              {t.close}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAdminUsageOpen} onOpenChange={setIsAdminUsageOpen}>
        <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-3xl p-0 overflow-hidden border-none">
          <div className="bg-white p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900">{t.adminUsage}</h3>
              <button onClick={() => setIsAdminUsageOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-4 text-gray-600 leading-relaxed">
              <p className="text-sm font-medium whitespace-pre-line">{t.adminUsageContent}</p>
              <div className="p-4 bg-gray-50 rounded-2xl space-y-2">
                <div className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 flex-shrink-0" />
                  <p className="text-xs">{t.adminMode}</p>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 flex-shrink-0" />
                  <p className="text-xs">{t.addCustomMember}</p>
                </div>
              </div>
            </div>
            <Button 
              className="w-full mt-8 h-14 rounded-2xl text-white font-bold" 
              style={{ backgroundColor: groupColor }}
              onClick={() => setIsAdminUsageOpen(false)}
            >
              {t.close}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAppInstallGuideOpen} onOpenChange={setIsAppInstallGuideOpen}>
        <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-3xl p-0 overflow-hidden border-none">
          <div className="bg-white p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900">{t.appInstallGuide}</h3>
              <button onClick={() => setIsAppInstallGuideOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 overflow-hidden shadow-sm border border-blue-100">
                  <img src="/icon.png" alt="App Icon" className="w-full h-full object-cover" onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }} />
                  <Download className="w-6 h-6 text-blue-500 absolute" style={{ zIndex: -1 }} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">{t.pwaTitle}</h3>
                  <p className="text-[11px] text-gray-500 font-medium">{t.pwaDesc}</p>
                </div>
              </div>

              {/* iOS Guide */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-gray-900 flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-900 mr-2"></span>
                  iPhone (Safari)
                </h4>
                <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
                  <div className="flex items-center space-x-3 text-sm text-gray-700">
                    <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                      <Share className="w-4 h-4 text-blue-500" />
                    </div>
                    <span>{t.pwaIosStep1}</span>
                  </div>
                  <div className="flex items-center space-x-3 text-sm text-gray-700">
                    <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                      <PlusSquare className="w-4 h-4 text-gray-600" />
                    </div>
                    <span className="font-medium">{t.pwaIosStep2}</span>
                  </div>
                </div>
              </div>

              {/* Android Guide */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-gray-900 flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-900 mr-2"></span>
                  Android (Chrome)
                </h4>
                <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
                  <div className="flex items-center space-x-3 text-sm text-gray-700">
                    <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                      <MoreVertical className="w-4 h-4 text-gray-600" />
                    </div>
                    <span>{t.pwaAndroidStep1}</span>
                  </div>
                  <div className="flex items-center space-x-3 text-sm text-gray-700">
                    <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4 text-theme-500" />
                    </div>
                    <span className="font-medium">{t.pwaAndroidStep2}</span>
                  </div>
                </div>
              </div>
            </div>

            <Button 
              className="w-full mt-8 h-14 rounded-2xl text-white font-bold" 
              style={{ backgroundColor: groupColor }}
              onClick={() => setIsAppInstallGuideOpen(false)}
            >
              {t.close}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Logout Confirmation Dialog */}
      <Dialog open={isLogoutDialogOpen} onOpenChange={setIsLogoutDialogOpen}>
        <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-900">{t.logout}</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-center text-gray-600 text-sm leading-relaxed">
            {t.logoutConfirm}
          </div>
          <div className="flex space-x-3 mt-2">
            <Button variant="outline" className="flex-1 rounded-xl py-6" onClick={() => setIsLogoutDialogOpen(false)}>
              {t.cancel}
            </Button>
            <Button variant="destructive" className="flex-1 rounded-xl py-6 font-bold" onClick={confirmLogout}>
              {t.logout}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Cropper */}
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
