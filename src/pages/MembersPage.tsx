import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useStore } from '../store';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Badge } from '../components/ui/badge';
import { Plus, ChevronRight, Mic2, Trash2, ImagePlus, ShieldCheck, Cake, Search, Filter } from 'lucide-react';
import { GROUPS, TEAMS, GENERATIONS, PRESET_MEMBERS } from '../lib/constants';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { cn, formatGeneration, getMemberName, getTranslatedEventType, getTranslatedGroupName } from '../lib/utils';

import { LanguageSelector, TRANSLATIONS } from '../components/LanguageSelector';
import { ImageCropper } from '../components/ImageCropper';

export default function MembersPage() {
  const navigate = useNavigate();
  const members = useStore(state => state.members);
  const addMember = useStore(state => state.addMember);
  const deleteMember = useStore(state => state.deleteMember);
  const userProfile = useStore(state => state.userProfile);
  const customMembers = useStore(state => state.customMembers);
  const addCustomMember = useStore(state => state.addCustomMember);
  const deleteCustomMember = useStore(state => state.deleteCustomMember);
  const updateUserProfile = useStore(state => state.updateUserProfile);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const t = TRANSLATIONS[userProfile.language];
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<string | null>(null);
  
  const groupColor = GROUPS.find(g => g.name === userProfile.selectedGroup)?.color || '#ec4899';
  // New member form state
  const [nameKR, setNameKR] = useState('');
  const [nameJP, setNameJP] = useState('');
  const [nameEN, setNameEN] = useState('');
  const [group, setGroup] = useState('');
  const [team, setTeam] = useState('');
  const [generation, setGeneration] = useState('');
  const [ddayYear, setDdayYear] = useState('');
  const [ddayMonth, setDdayMonth] = useState('');
  const [ddayDay, setDdayDay] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);

  // Admin mode state
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');
  const [filterTeam, setFilterTeam] = useState('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [adminNameKR, setAdminNameKR] = useState('');
  const [adminNameJP, setAdminNameJP] = useState('');
  const [adminNameEN, setAdminNameEN] = useState('');
  const [adminGroup, setAdminGroup] = useState('');
  const [adminTeam, setAdminTeam] = useState('');
  const [adminGen, setAdminGen] = useState('');
  const [adminBirthdate, setAdminBirthdate] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameKR || !group) return;
    
    // Close dialog immediately for better UX
    setIsDialogOpen(false);
    
    // Defer the heavy state update to allow the dialog to close smoothly
    setTimeout(() => {
      const preset = PRESET_MEMBERS.find(m => m.name === nameKR && m.group === group);
      const custom = customMembers.find(m => m.name === nameKR && m.group === group);
      const names = preset?.names || custom?.names || { KR: nameKR, JP: nameKR, EN: nameKR };

      addMember({
        name: nameKR,
        names: names,
        group,
        team,
        generation,
        ddayDate: (ddayYear && ddayMonth && ddayDay) 
          ? `${ddayYear}-${ddayMonth.padStart(2, '0')}-${ddayDay.padStart(2, '0')}`
          : new Date().toISOString().split('T')[0],
        birthdate,
        imageUrl,
      });
      
      setNameKR('');
      setNameJP('');
      setNameEN('');
      setGroup('');
      setTeam('');
      setGeneration('');
      setDdayYear('');
      setDdayMonth('');
      setDdayDay('');
      setBirthdate('');
      setImageUrl('');
    }, 50);
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setMemberToDelete(id);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (memberToDelete) {
      deleteMember(memberToDelete);
      setIsDeleteConfirmOpen(false);
      setMemberToDelete(null);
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
    // Reset input so the same file can be selected again if needed
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleCropComplete = (croppedUrl: string) => {
    setImageUrl(croppedUrl);
    setCropImageSrc(null);
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImageUrl('');
  };

  const filteredMembers = members.filter(m => {
    const name = getMemberName(m, userProfile.language).toLowerCase();
    const matchesSearch = name.includes(searchQuery.toLowerCase());
    const matchesGroup = filterGroup === 'all' || m.group === filterGroup;
    const matchesTeam = filterTeam === 'all' || m.team === filterTeam;
    return matchesSearch && matchesGroup && matchesTeam;
  });

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="px-4 py-4 bg-white border-b border-gray-100 flex flex-col sticky top-0 z-10 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900" style={{ color: groupColor }}>{t.myFav}</h1>
          <div className="flex items-center space-x-1">
            {userProfile.isAdmin && (
              <button 
                onClick={() => setIsAdminDialogOpen(true)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-theme-500"
                title={t.adminMode}
              >
                <ShieldCheck className="w-5 h-5" />
              </button>
            )}
            <LanguageSelector />
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="text-white border-none rounded-full px-4" style={{ backgroundColor: groupColor }}>
                  <Plus className="w-4 h-4 mr-1" /> {t.add}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] w-[90vw] rounded-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{t.registerNewMember}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddMember} className="space-y-4 mt-4">
                  <div className="flex justify-center mb-6">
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
                    <Label htmlFor="group">{t.group}</Label>
                    <Select value={group} onValueChange={(val) => { setGroup(val); setTeam(''); setGeneration(''); }}>
                      <SelectTrigger className="rounded-xl h-12">
                        <SelectValue placeholder={t.placeholderGroup} />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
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
                    <Label htmlFor="team">{t.team} {t.optional}</Label>
                    <Select value={team} onValueChange={(val) => { setTeam(val); setGeneration(''); }} disabled={!group}>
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
                    <Label htmlFor="generation">{t.generation} {t.optional}</Label>
                    <Select value={generation} onValueChange={(val) => { setGeneration(val); }} disabled={!group}>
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
                    <Select value={nameKR} onValueChange={(val) => {
                      setNameKR(val);
                      const preset = PRESET_MEMBERS.find(m => m.name === val && m.group === group);
                      const custom = customMembers.find(m => m.name === val && m.group === group);
                      if (preset?.birthdate) setBirthdate(preset.birthdate);
                      else if (custom?.birthdate) setBirthdate(custom.birthdate);
                    }} disabled={!group}>
                      <SelectTrigger className="rounded-xl h-12">
                        <SelectValue placeholder={t.placeholderName}>
                          {nameKR ? getMemberName([...PRESET_MEMBERS, ...customMembers].find(m => m.name === nameKR && m.group === group), userProfile.language) : undefined}
                        </SelectValue>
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
                    <Label htmlFor="birthdate" className="flex items-center">
                      <Cake className="w-3 h-3 mr-1 text-pink-400" /> {t.memberBirthday}
                    </Label>
                    <Input id="birthdate" type="date" value={birthdate} onChange={e => setBirthdate(e.target.value)} className="rounded-xl h-12" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ddayDate">{t.ddayDate}</Label>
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
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t.placeholderName}
              className="pl-9 rounded-full bg-gray-50 border-none h-10"
            />
          </div>
          <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full border-gray-200">
                <Filter className={cn("w-4 h-4", (filterGroup !== 'all' || filterTeam !== 'all') ? "text-theme-500" : "text-gray-400")} />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px] w-[90vw] rounded-2xl">
              <DialogHeader>
                <DialogTitle>{t.filter}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>{t.group}</Label>
                  <Select value={filterGroup} onValueChange={(val) => { setFilterGroup(val); setFilterTeam('all'); }}>
                    <SelectTrigger className="rounded-xl h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">{t.all}</SelectItem>
                      {GROUPS.map(g => (
                        <SelectItem key={g.name} value={g.name}>{getTranslatedGroupName(g.name, userProfile.language)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t.team}</Label>
                  <Select value={filterTeam} onValueChange={setFilterTeam} disabled={filterGroup === 'all'}>
                    <SelectTrigger className="rounded-xl h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all">{t.all}</SelectItem>
                      {filterGroup !== 'all' && TEAMS[filterGroup]?.map(team => (
                        <SelectItem key={team.id} value={team.id}>{(t as any)[`TEAM_${team.id}`] || team.id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex space-x-2 pt-2">
                  <Button 
                    variant="outline" 
                    className="flex-1 rounded-xl"
                    onClick={() => {
                      setFilterGroup('all');
                      setFilterTeam('all');
                      setIsFilterOpen(false);
                    }}
                  >
                    {t.reset}
                  </Button>
                  <Button 
                    className="flex-1 rounded-xl text-white"
                    style={{ backgroundColor: groupColor }}
                    onClick={() => setIsFilterOpen(false)}
                  >
                    {t.apply}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <div className="flex-1 p-4 space-y-3 overflow-y-auto scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        {filteredMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 space-y-4">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ backgroundColor: `${groupColor}10` }}>
              <Mic2 className="w-8 h-8" style={{ color: groupColor }} />
            </div>
            <p>{t.noMembers}</p>
            <p className="text-sm text-center px-4">{t.addMemberGuide}</p>
          </div>
        ) : (
          filteredMembers.map((member) => (
            <Card 
              key={member.id} 
              className="overflow-hidden border-none shadow-sm hover:shadow-md transition-all cursor-pointer group"
              onClick={() => navigate(`/members/${member.id}`)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-theme-100 to-purple-100 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
                    {member.imageUrl ? (
                      <img src={member.imageUrl} alt={getMemberName(member, userProfile.language)} className="w-full h-full object-cover" />
                    ) : (
                      <Mic2 className="w-6 h-6 text-theme-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{getMemberName(member, userProfile.language)}</h3>
                    <div className="flex items-center space-x-2 mt-1 flex-wrap gap-y-1">
                      <Badge variant="secondary" className="text-white border-none" style={{ backgroundColor: GROUPS.find(g => g.name === member.group)?.color || '#f390b0' }}>{getTranslatedGroupName(member.group, userProfile.language)}</Badge>
                      {member.team && (
                        <Badge variant="outline" className="text-white border-none" style={{ backgroundColor: TEAMS[member.group]?.find(t => t.id === member.team)?.color || '#f390b0' }}>
                          {getTranslatedEventType(`TEAM_${member.team}`, userProfile.language)}
                        </Badge>
                      )}
                      {member.generation && (
                        <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                          {formatGeneration(member.generation, userProfile.language)}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={(e) => handleDeleteClick(e, member.id)}
                    className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-theme-400 transition-colors" />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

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
              className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold"
              onClick={confirmDelete}
            >
              {t.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Admin Mode Dialog */}
      <Dialog open={isAdminDialogOpen} onOpenChange={setIsAdminDialogOpen}>
        <DialogContent className="sm:max-w-[425px] w-[90vw] rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <ShieldCheck className="w-5 h-5 mr-2 text-theme-500" />
              {t.adminMode}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>{t.customMemberGroup}</Label>
              <Select value={adminGroup} onValueChange={setAdminGroup}>
                <SelectTrigger className="rounded-xl h-11">
                  <SelectValue placeholder={t.placeholderGroup} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {GROUPS.map(g => (
                    <SelectItem key={g.name} value={g.name}>{getTranslatedGroupName(g.name, userProfile.language)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.customMemberTeam}</Label>
              <Select value={adminTeam} onValueChange={setAdminTeam} disabled={!adminGroup}>
                <SelectTrigger className="rounded-xl h-11">
                  <SelectValue placeholder={t.placeholderTeam} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {adminGroup && TEAMS[adminGroup]?.map(team => (
                    <SelectItem key={team.id} value={team.id}>{(t as any)[`TEAM_${team.id}`] || team.id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.customMemberGen}</Label>
              <Select value={adminGen} onValueChange={setAdminGen} disabled={!adminGroup}>
                <SelectTrigger className="rounded-xl h-11">
                  <SelectValue placeholder={t.placeholderGeneration} />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] rounded-xl">
                  {adminGroup && GENERATIONS[adminGroup]?.map(gen => (
                    <SelectItem key={gen} value={gen}>{formatGeneration(gen, userProfile.language)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.customMemberName} (KR)</Label>
              <Input 
                value={adminNameKR} 
                onChange={e => setAdminNameKR(e.target.value)} 
                placeholder="이름 (KR)"
                className="rounded-xl h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.customMemberName} (JP)</Label>
              <Input 
                value={adminNameJP} 
                onChange={e => setAdminNameJP(e.target.value)} 
                placeholder="名前 (JP)"
                className="rounded-xl h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.customMemberName} (EN)</Label>
              <Input 
                value={adminNameEN} 
                onChange={e => setAdminNameEN(e.target.value)} 
                placeholder="Name (EN)"
                className="rounded-xl h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.customMemberBirthdate}</Label>
              <Input 
                type="date"
                value={adminBirthdate} 
                onChange={e => setAdminBirthdate(e.target.value)} 
                className="rounded-xl h-11"
              />
            </div>
            <Button 
              className="w-full text-white bg-theme-500 rounded-xl h-12 font-bold"
              disabled={!adminNameKR || !adminGroup}
              onClick={() => {
                addCustomMember({
                  group: adminGroup,
                  team: adminTeam,
                  generation: adminGen,
                  name: adminNameKR,
                  names: { KR: adminNameKR, JP: adminNameJP || adminNameKR, EN: adminNameEN || adminNameKR },
                  birthdate: adminBirthdate
                });
                setAdminNameKR('');
                setAdminNameJP('');
                setAdminNameEN('');
                setAdminBirthdate('');
                // Keep group/team/gen for easier batch adding
              }}
            >
              {t.addCustomMember}
            </Button>

            <div className="pt-4 border-t">
              <Label className="text-xs text-gray-400 mb-2 block">{t.customMemberList}</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {customMembers.map((m, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                    <span>[{m.group}] {m.name}</span>
                    <button onClick={() => deleteCustomMember(i)} className="text-red-400 p-1">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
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
