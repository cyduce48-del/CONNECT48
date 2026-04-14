import React, { useState, useRef } from 'react';
import { useStore, Language } from '../store';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ImagePlus, Trash2, User, Edit2, Globe, Cake } from 'lucide-react';
import { cn, formatGeneration, getMemberName } from '../lib/utils';
import { TRANSLATIONS } from '../components/LanguageSelector';
import { GROUPS, TEAMS, GENERATIONS, PRESET_MEMBERS } from '../lib/constants';
import { ImageCropper } from '../components/ImageCropper';

export default function OnboardingPage() {
  const { userProfile, updateUserProfile, setLanguage, addMember, customMembers } = useStore();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  
  // Favorite Member Fields
  const [memberName, setMemberName] = useState('');
  const [memberImageUrl, setMemberImageUrl] = useState('');
  const [memberTeam, setMemberTeam] = useState('');
  const [memberGen, setMemberGen] = useState('');
  const [memberDdayYear, setMemberDdayYear] = useState('');
  const [memberDdayMonth, setMemberDdayMonth] = useState('');
  const [memberDdayDay, setMemberDdayDay] = useState('');
  const [memberBirthdate, setMemberBirthdate] = useState('');
  
  const [cropImageSrc, setCropImageSrc] = useState<{ src: string, type: 'user' | 'member' } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const memberFileInputRef = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[userProfile.language];

  const getMemberPlaceholder = () => {
    const lang = userProfile.language;
    if (lang === 'KR') {
      switch (selectedGroup) {
        case 'AKB48': return '(예:쿠라노오 나루미)';
        case 'SKE48': return '(예:마츠모토 치카코)';
        case 'NMB48': return '(예:시오츠키 케이토)';
        case 'HKT48': return '(예:토요나가 아키)';
        case 'NGT48': return '(예:오오츠카 나나미)';
        case 'STU48': return '(예:오카다 아즈미)';
        default: return t.placeholderName;
      }
    } else if (lang === 'JP') {
      switch (selectedGroup) {
        case 'AKB48': return '(예:倉野尾 成美)';
        case 'SKE48': return '(예:松本 慈子)';
        case 'NMB48': return '(예:塩月 希依音)';
        case 'HKT48': return '(예:豊永 阿紀)';
        case 'NGT48': return '(예:大塚 七海)';
        case 'STU48': return '(예:岡田 あずみ)';
        default: return t.placeholderName;
      }
    } else {
      switch (selectedGroup) {
        case 'AKB48': return '(예:KURANOO NARUMI)';
        case 'SKE48': return '(예:MATSUMOTO CHIKAKO)';
        case 'NMB48': return '(예:SHIOTSUKI KEITO)';
        case 'HKT48': return '(예:Toyonaga Aki)';
        case 'NGT48': return '(예:Ōtsuka Nanami)';
        case 'STU48': return '(예:Okada Azumi)';
        default: return t.placeholderName;
      }
    }
  };

  const handleStart = () => {
    if (!name?.trim() || !selectedGroup || !memberName?.trim()) return;
    
    // Find the member object to get its full data including 'names'
    const memberObj = [...PRESET_MEMBERS, ...customMembers].find(m => m.name === memberName && m.group === selectedGroup);

    // Update user profile
    updateUserProfile({
      name,
      imageUrl,
      selectedGroup,
      isOnboarded: true,
    });
    
    // Add initial favorite member
    addMember({
      name: memberName,
      names: memberObj?.names || { KR: memberName, JP: memberName, EN: memberName },
      group: selectedGroup,
      team: memberTeam,
      generation: memberGen,
      imageUrl: memberImageUrl,
      ddayDate: (memberDdayYear && memberDdayMonth && memberDdayDay) 
        ? `${memberDdayYear}-${memberDdayMonth.padStart(2, '0')}-${memberDdayDay.padStart(2, '0')}`
        : new Date().toISOString().split('T')[0],
      birthdate: memberBirthdate,
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'user' | 'member') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCropImageSrc({ src: reader.result as string, type });
      };
      reader.readAsDataURL(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleCropComplete = (croppedUrl: string) => {
    if (cropImageSrc?.type === 'user') {
      setImageUrl(croppedUrl);
    } else if (cropImageSrc?.type === 'member') {
      setMemberImageUrl(croppedUrl);
    }
    setCropImageSrc(null);
  };

  return (
    <div className="flex flex-col items-center min-h-full bg-white p-6 pb-12 overflow-y-auto scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
      <div className="w-full max-w-sm space-y-8 text-center pt-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-theme-500 tracking-tighter">Connect48</h1>
          <div className="flex justify-center space-x-1 mt-2">
            {[1, 2, 3].map((s) => (
              <div 
                key={s} 
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-300",
                  step === s ? "w-6 bg-theme-500" : "bg-theme-100"
                )} 
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col items-center justify-center min-h-[300px]">
            <div className="w-full">
              <Select value={userProfile.language} onValueChange={(val) => setLanguage(val as Language)}>
                <SelectTrigger className="rounded-2xl h-14 border-theme-100 bg-theme-50/30 text-lg font-bold w-full flex justify-center">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] rounded-2xl">
                  <SelectItem value="KR">한국어</SelectItem>
                  <SelectItem value="JP">日本語</SelectItem>
                  <SelectItem value="EN">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button 
              onClick={() => setStep(2)}
              className="w-full h-14 bg-theme-500 hover:bg-theme-600 text-white font-bold rounded-2xl shadow-lg shadow-theme-100 transition-all active:scale-95 text-lg"
            >
              {t.next}
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex flex-col items-center">
              <div 
                className="w-32 h-32 rounded-full bg-gray-50 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-200 hover:border-theme-300 relative group shadow-inner"
                onClick={() => fileInputRef.current?.click()}
              >
                {imageUrl ? (
                  <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center text-gray-400">
                    <ImagePlus className="w-10 h-10 mb-2" />
                    <span className="text-xs text-center px-4 leading-tight font-medium">{t.userPhoto}</span>
                  </div>
                )}
                {imageUrl && (
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Edit2 className="w-8 h-8 text-white" />
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={(e) => handleImageUpload(e, 'user')} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            <div className="space-y-2 text-left">
              <Label htmlFor="nickname" className="text-gray-600 ml-1 font-bold">{t.nickname}</Label>
              <Input 
                id="nickname" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder={t.nicknamePlaceholder}
                className="rounded-2xl h-14 border-gray-200 focus:border-theme-300 focus:ring-theme-300 text-lg"
              />
            </div>

            <div className="space-y-2 text-left">
              <Label className="text-gray-600 ml-1 font-bold">{t.groupSelect}</Label>
              <div className="grid grid-cols-3 gap-2">
                {GROUPS.map((group) => (
                  <button
                    key={group.name}
                    onClick={() => {
                      setSelectedGroup(group.name);
                      setMemberTeam('');
                      setMemberGen('');
                      setMemberName('');
                    }}
                    className={cn(
                      "h-12 rounded-2xl text-xs font-black transition-all border-2",
                      selectedGroup === group.name 
                        ? "border-theme-500 bg-theme-50 text-theme-600" 
                        : "border-gray-100 bg-gray-50 text-gray-400 hover:border-theme-200"
                    )}
                    style={selectedGroup === group.name ? { borderColor: group.color, color: group.color } : {}}
                  >
                    {group.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <Button 
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1 h-14 border-gray-200 text-gray-500 font-bold rounded-2xl hover:bg-gray-50 transition-all active:scale-95 text-lg"
              >
                {t.prev}
              </Button>
              <Button 
                onClick={() => setStep(3)}
                disabled={!name?.trim() || !selectedGroup}
                className="flex-[2] h-14 bg-theme-500 hover:bg-theme-600 text-white font-bold rounded-2xl shadow-lg shadow-theme-100 transition-all active:scale-95 disabled:opacity-50 text-lg"
              >
                {t.next}
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex flex-col items-center">
              <div 
                className="w-32 h-32 rounded-full bg-gray-50 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-gray-200 hover:border-theme-300 relative group shadow-inner"
                onClick={() => memberFileInputRef.current?.click()}
              >
                {memberImageUrl ? (
                  <img src={memberImageUrl} alt="Member Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center text-gray-400">
                    <User className="w-10 h-10 mb-2" />
                    <span className="text-xs text-center px-4 leading-tight font-medium">{t.memberPhoto}</span>
                  </div>
                )}
                {memberImageUrl && (
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Edit2 className="w-8 h-8 text-white" />
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={memberFileInputRef} 
                onChange={(e) => handleImageUpload(e, 'member')} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            <div className="space-y-4 pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 text-left">
                  <Label className="text-gray-600 ml-1 font-bold">{t.team}</Label>
                  <Select value={memberTeam} onValueChange={(val) => { setMemberTeam(val); setMemberGen(''); setMemberName(''); }}>
                    <SelectTrigger className="rounded-2xl h-14 border-gray-200">
                      <SelectValue placeholder={t.placeholderTeam}>
                        {memberTeam ? (t as any)[`TEAM_${memberTeam}`] || memberTeam : undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      {TEAMS[selectedGroup]?.map(team => {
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
                <div className="space-y-2 text-left">
                  <Label className="text-gray-600 ml-1 font-bold">{t.generation}</Label>
                  <Select value={memberGen} onValueChange={(val) => { setMemberGen(val); setMemberName(''); }}>
                    <SelectTrigger className="rounded-2xl h-14 border-gray-200">
                      <SelectValue placeholder={t.placeholderGeneration}>
                        {memberGen ? formatGeneration(memberGen, userProfile.language) : undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] rounded-2xl">
                      {selectedGroup && GENERATIONS[selectedGroup]
                        ?.filter(gen => 
                          [...PRESET_MEMBERS, ...customMembers].some(m => 
                            m.group === selectedGroup && 
                            (!memberTeam || m.team === memberTeam) && 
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
              </div>

              <div className="space-y-2 text-left">
                <Label className="text-gray-600 ml-1 font-bold">{t.name}</Label>
                <Select value={memberName} onValueChange={(val) => {
                  setMemberName(val);
                  // Auto-fill birthdate
                  const preset = PRESET_MEMBERS.find(m => m.name === val && m.group === selectedGroup);
                  const custom = customMembers.find(m => m.name === val && m.group === selectedGroup);
                  if (preset?.birthdate) setMemberBirthdate(preset.birthdate);
                  else if (custom?.birthdate) setMemberBirthdate(custom.birthdate);
                }}>
                  <SelectTrigger className="rounded-2xl h-14 border-gray-200">
                    <SelectValue placeholder={t.placeholderName}>
                      {memberName ? getMemberName([...PRESET_MEMBERS, ...customMembers].find(m => m.name === memberName && m.group === selectedGroup), userProfile.language) : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px] rounded-2xl">
                    {selectedGroup && [...PRESET_MEMBERS, ...customMembers]
                      .filter(m => m.group === selectedGroup && (!memberTeam || m.team === memberTeam) && (!memberGen || m.generation === memberGen))
                      .map((m, i) => (
                        <SelectItem key={`${m.name}-${i}`} value={m.name}>
                          {getMemberName(m, userProfile.language)}
                        </SelectItem>
                      ))
                    }
                    {selectedGroup && [...PRESET_MEMBERS, ...customMembers].filter(m => m.group === selectedGroup).length === 0 && (
                      <div className="p-4 text-center text-xs text-gray-400">
                        {t.onboardingNoMembers}
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 text-left">
                <Label className="text-gray-600 ml-1 font-bold flex items-center">
                  <Cake className="w-3 h-3 mr-1 text-pink-400" /> {t.memberBirthday}
                </Label>
                <Input 
                  type="date"
                  value={memberBirthdate} 
                  onChange={(e) => setMemberBirthdate(e.target.value)} 
                  className="rounded-2xl h-14 border-gray-200 focus:border-theme-300 focus:ring-theme-300 text-lg"
                />
              </div>

              <div className="space-y-2 text-left">
                <Label className="text-gray-600 ml-1 font-bold">{t.ddayDate}</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Input 
                    placeholder="YYYY" 
                    value={memberDdayYear} 
                    onChange={(e) => setMemberDdayYear(e.target.value)} 
                    className="rounded-2xl h-14 border-gray-200 focus:border-theme-300 focus:ring-theme-300 text-lg text-center"
                  />
                  <Input 
                    placeholder="MM" 
                    value={memberDdayMonth} 
                    onChange={(e) => setMemberDdayMonth(e.target.value)} 
                    className="rounded-2xl h-14 border-gray-200 focus:border-theme-300 focus:ring-theme-300 text-lg text-center"
                  />
                  <Input 
                    placeholder="DD" 
                    value={memberDdayDay} 
                    onChange={(e) => setMemberDdayDay(e.target.value)} 
                    className="rounded-2xl h-14 border-gray-200 focus:border-theme-300 focus:ring-theme-300 text-lg text-center"
                  />
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <Button 
                variant="outline"
                onClick={() => setStep(2)}
                className="flex-1 h-14 border-gray-200 text-gray-500 font-bold rounded-2xl hover:bg-gray-50 transition-all active:scale-95 text-lg"
              >
                {t.prev}
              </Button>
              <Button 
                onClick={handleStart} 
                disabled={!memberName?.trim()}
                className="flex-[2] h-14 bg-theme-500 hover:bg-theme-600 text-white font-bold rounded-2xl shadow-lg shadow-theme-100 transition-all active:scale-95 disabled:opacity-50 text-lg"
                style={selectedGroup ? { backgroundColor: GROUPS.find(g => g.name === selectedGroup)?.color } : {}}
              >
                {t.start}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Image Cropper */}
      {cropImageSrc && (
        <ImageCropper
          imageSrc={cropImageSrc.src}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropImageSrc(null)}
        />
      )}
    </div>
  );
}
