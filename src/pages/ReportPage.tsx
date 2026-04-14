import React, { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useStore, LogEntry, Member } from '../store';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { ArrowLeft, ChevronRight, Laptop, HandHeart, Star, Music, Ticket } from 'lucide-react';
import { TRANSLATIONS } from '../components/LanguageSelector';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { cn, getMemberName } from '../lib/utils';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

const EVENT_ICONS: Record<string, React.ElementType> = {
  '온라인': Laptop,
  '오프라인': HandHeart,
  '이벤트': Star,
  '콘서트': Music,
  '극장 공연': Ticket,
};

const EVENT_COLORS: Record<string, string> = {
  '온라인': '#AEEEEE',
  '오프라인': '#D3D3D3',
  '이벤트': '#FEF08A',
  '콘서트': '#F6C1CC',
  '극장 공연': '#CDB4DB',
};

const MEMBER_COLORS = [
  '#FF9999', '#99FF99', '#9999FF', '#FFFF99', '#FF99FF', '#99FFFF',
  '#FFCC99', '#CCFF99', '#99CCFF', '#FF99CC', '#CC99FF', '#99FFCC'
];

export default function ReportPage() {
  const navigate = useNavigate();
  const { logs, members, userProfile } = useStore();
  const t = TRANSLATIONS[userProfile.language];

  // Data for Member Ratio (Outer Ring)
  const memberData = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(log => {
      log.memberIds?.forEach(id => {
        const member = members.find(m => m.id === id);
        const name = member ? getMemberName(member, userProfile.language) : 'Unknown';
        counts[name] = (counts[name] || 0) + 1;
      });
    });
    return Object.entries(counts).map(([name, value], index) => ({
      name,
      value,
      color: MEMBER_COLORS[index % MEMBER_COLORS.length]
    }));
  }, [logs, members]);

  // Data for Event Ratio (Inner Ring)
  const eventData = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(log => {
      counts[log.eventType] = (counts[log.eventType] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: EVENT_COLORS[name] || '#ccc'
    }));
  }, [logs]);

  const totalReviews = logs.length;

  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    if (!selectedCategory) return [];
    return logs.filter(log => log.eventType === selectedCategory)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [logs, selectedCategory]);

  return (
    <div className="flex flex-col h-full bg-gray-50 pb-20">
      <header className="px-4 py-4 bg-white border-b border-theme-100 flex items-center sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="mr-3 p-1 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">{t.report}</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        {/* Dashboard Card */}
        <Card className="border-none shadow-md overflow-hidden bg-white rounded-3xl">
          <CardContent className="p-6">
            <h3 className="text-center font-bold text-gray-800 mb-4">{t.dashboard}</h3>
            
            <div className="h-64 w-full relative min-h-[256px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  {/* Outer Ring: Members */}
                  <Pie
                    data={memberData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {memberData.map((entry, index) => (
                      <Cell key={`cell-outer-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {/* Inner Ring: Events */}
                  <Pie
                    data={eventData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {eventData.map((entry, index) => (
                      <Cell key={`cell-inner-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              
              {/* Center Total Count */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="w-16 h-16 rounded-full bg-white shadow-inner flex flex-col items-center justify-center border border-gray-50">
                  <span className="text-xl font-black text-theme-500 leading-none">{totalReviews}</span>
                  <span className="text-[10px] text-gray-400 font-medium mt-1">{t.reviews}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-center flex-wrap gap-4 mt-6">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-theme-300" />
                <span className="text-xs text-gray-500">{t.memberRatio}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-blue-300" />
                <span className="text-xs text-gray-500">{t.eventRatio}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Category List */}
        <div className="space-y-3">
          {Object.keys(EVENT_COLORS).map(category => {
            const count = logs.filter(l => l.eventType === category).length;
            const Icon = EVENT_ICONS[category];
            const isSelected = selectedCategory === category;

            return (
              <button
                key={category}
                onClick={() => setSelectedCategory(isSelected ? null : category)}
                className={cn(
                  "w-full flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm transition-all border-2",
                  isSelected ? "border-theme-200 bg-theme-50/30" : "border-transparent hover:border-gray-100"
                )}
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-xl" style={{ backgroundColor: `${EVENT_COLORS[category]}33` }}>
                    <Icon className="w-5 h-5" style={{ color: EVENT_COLORS[category] }} />
                  </div>
                  <span className="font-bold text-gray-800">
                    {category === '온라인' ? t.online : 
                     category === '오프라인' ? t.offline : 
                     category === '이벤트' ? t.event : 
                     category === '콘서트' ? t.concert : 
                     category === '극장 공연' ? t.theater : category}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-500">
                    {category === '온라인' ? t.online : 
                     category === '오프라인' ? t.offline : 
                     category === '이벤트' ? t.event : 
                     category === '콘서트' ? t.concert : 
                     category === '극장 공연' ? t.theater : category} {count}{t.reviews}
                  </span>
                  <ChevronRight className={cn("w-4 h-4 text-gray-300 transition-transform", isSelected && "rotate-90")} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Drill-down List */}
        {selectedCategory && (
          <div className="space-y-4 pt-2">
            <h4 className="font-bold text-gray-800 ml-1">
              {selectedCategory === '온라인' ? t.online : 
               selectedCategory === '오프라인' ? t.offline : 
               selectedCategory === '이벤트' ? t.event : 
               selectedCategory === '콘서트' ? t.concert : 
               selectedCategory === '극장 공연' ? t.theater : selectedCategory} {t.reviews}
            </h4>
            {filteredLogs.map(log => (
              <Card 
                key={log.id} 
                className="border-none shadow-sm rounded-2xl overflow-hidden hover:shadow-md transition-all cursor-pointer"
                onClick={() => navigate(`/chat/${log.id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="font-bold text-gray-900">
                        {log.eventName || (log.memberIds && log.memberIds[0] ? getMemberName(members.find(m => m.id === log.memberIds![0]), userProfile.language) : log.memberNickname) || (
                          selectedCategory === '온라인' ? t.online : 
                          selectedCategory === '오프라인' ? t.offline : 
                          selectedCategory === '이벤트' ? t.event : 
                          selectedCategory === '콘서트' ? t.concert : 
                          selectedCategory === '극장 공연' ? t.theater : selectedCategory
                        )}
                      </h5>
                      <p className="text-xs text-gray-400 mt-1">
                        {format(new Date(log.date), userProfile.language === 'KR' ? 'yyyy.MM.dd' : 'MMM d, yyyy')}
                      </p>
                    </div>
                    <Badge className="bg-theme-50 text-theme-500 border-none text-[10px]">{t.viewDetail}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
