import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { dataService } from '../services/dataService';
import { firestoreService } from '../services/firestoreService';
import { VERIFIED_SITE_SECTIONS } from '../data/verifiedKnowledgeSummary';
import { Hotel, Landmark, Restaurant } from '../types';
import {
  Sparkles,
  X,
  Calendar,
  Compass,
  UtensilsCrossed,
  Copy,
  Check,
  Printer,
  Send,
  Bot,
  ArrowUpRight,
  AlertCircle
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedSectionIds?: string[];
  hasVerifiedData?: boolean;
}

interface SmartTouristAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectHotel?: (h: Hotel) => void;
  onSelectLandmark?: (l: Landmark) => void;
  onSelectRestaurant?: (r: Restaurant) => void;
  onNavigateSection?: (sectionId: string) => void;
}

export const SmartTouristAssistantModal: React.FC<SmartTouristAssistantModalProps> = ({
  isOpen,
  onClose,
  onSelectHotel,
  onNavigateSection
}) => {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'ai' | 'itinerary'>('ai');

  // Gemini AI Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Itinerary Planner State
  const [days, setDays] = useState<number>(3);
  const [travelerType, setTravelerType] = useState<'family' | 'luxury' | 'culture' | 'budget'>('family');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiLoading]);

  if (!isOpen) return null;

  const itinerary = dataService.generateItinerary({
    days,
    travelerType,
    language
  });

  const handleAskAssistant = async (promptText?: string) => {
    const q = (promptText ?? inputQuery).trim();
    if (!q || aiLoading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: q
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInputQuery('');
    setAiError(null);
    setAiLoading(true);

    try {
      const [liveDirectory, liveNews, liveAds] = await Promise.all([
        firestoreService.listPublishedDirectoryListings().catch(() => []),
        firestoreService.listPublishedNews().catch(() => []),
        firestoreService.listApprovedAds().catch(() => [])
      ]);

      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          language,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          liveContext: {
            directory: liveDirectory.map((d) => ({
              nameAr: d.nameAr,
              nameEn: d.nameEn,
              category: d.category,
              city: d.cityEn,
              websiteUrl: d.websiteUrl
            })),
            news: liveNews.map((n) => ({
              titleAr: n.titleAr,
              titleEn: n.titleEn,
              category: n.category,
              sourceName: n.sourceName,
              publishedDate: n.publishedDate
            })),
            ads: liveAds.map((a) => ({
              businessName: a.businessName,
              titleAr: a.titleAr,
              titleEn: a.titleEn,
              targetSection: a.targetSection
            }))
          }
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data.error || 'AI service error');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          suggestedSectionIds: data.suggestedSectionIds || [],
          hasVerifiedData: data.hasVerifiedData
        }
      ]);
      firestoreService.trackEvent('aiQueries');
    } catch {
      setAiError(
        language === 'ar'
          ? 'تعذر الاتصال بخدمة المساعد الذكي حالياً. يرجى المحاولة مجدداً.'
          : 'Unable to reach AI assistant service. Please try again.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyPlan = () => {
    let text = `${language === 'ar' ? '🇧🇭 برنامجك السياحي المقترح - اكتشف البحرين' : '🇧🇭 Your Bahrain Itinerary - Discover Bahrain'}\n`;
    text += `${language === 'ar' ? 'المدة:' : 'Duration:'} ${days} ${language === 'ar' ? 'أيام' : 'Days'} | ${language === 'ar' ? 'النمط:' : 'Type:'} ${travelerType}\n\n`;
    if (itinerary.suggestedHotel) {
      text += `${language === 'ar' ? '🏨 الفندق المقترح للإقامة:' : '🏨 Suggested Hotel:'} ${
        language === 'ar' ? itinerary.suggestedHotel.nameAr : itinerary.suggestedHotel.nameEn
      } (${itinerary.suggestedHotel.areaAr})\n\n`;
    }

    itinerary.days.forEach((d) => {
      text += `--- ${language === 'ar' ? d.titleAr : d.titleEn} ---\n`;
      text += `☀️ ${d.morning.time}: ${language === 'ar' ? d.morning.activityAr : d.morning.activityEn}\n`;
      text += `🍽️ ${d.lunch.time}: ${language === 'ar' ? d.lunch.activityAr : d.lunch.activityEn}\n`;
      text += `🏛️ ${d.afternoon.time}: ${language === 'ar' ? d.afternoon.activityAr : d.afternoon.activityEn}\n`;
      text += `🌙 ${d.evening.time}: ${language === 'ar' ? d.evening.activityAr : d.evening.activityEn}\n\n`;
    });

    text += `https://discover-albahrian.vercel.app/`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const quickPrompts =
    language === 'ar'
      ? [
          'ما هي أفضل المعالم التراثية والثقافية في البحرين؟',
          'اقترح لي فنادق ومطاعم بحرينية موثقة في المنامة والمحرق',
          'ما هي أبرز المهرجانات والفعاليات المعتمدة في البحرين؟',
          'ما هي مزايا الاستثمار في البحرين والتملك الأجنبي؟'
        ]
      : [
          'What are the top UNESCO heritage landmarks in Bahrain?',
          'Recommend verified hotels and traditional restaurants in Manama',
          'Which major cultural events and festivals happen in Bahrain?',
          'Tell me about investment advantages and FinTech opportunities in Bahrain'
        ];

  const resolveSectionTitle = (id: string) => {
    const found = VERIFIED_SITE_SECTIONS.find((s) => s.id === id);
    if (!found) return id;
    return language === 'ar' ? found.titleAr : found.titleEn;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center justify-between bg-stone-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C8102E] flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold font-display tracking-tight text-white">
                {language === 'ar' ? 'مساعد اكتشف البحرين الذكي (Gemini AI)' : 'Discover Bahrain Gemini AI Assistant'}
              </h3>
              <p className="text-xs text-stone-300">
                {language === 'ar'
                  ? 'إجابات موثوقة ومستندة حصراً على بيانات المنصة والمصادر الرسمية المعتمدة'
                  : 'Verified bilingual answers grounded strictly in platform & official authority data'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-3 pb-2 bg-stone-50 border-b border-stone-200 flex gap-2">
          <button
            onClick={() => setActiveTab('ai')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'ai'
                ? 'bg-[#C8102E] text-white'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>{language === 'ar' ? 'المحادثة الذكية (AI)' : 'AI Concierge Chat'}</span>
          </button>
          <button
            onClick={() => setActiveTab('itinerary')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'itinerary'
                ? 'bg-[#C8102E] text-white'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>{language === 'ar' ? 'مخطط الرحلة اليومي' : 'Day-by-Day Itinerary'}</span>
          </button>
        </div>

        {/* Body */}
        {activeTab === 'ai' ? (
          <div className="flex flex-col flex-1 min-h-0 bg-stone-50/50">
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div className="bg-white p-5 rounded-2xl border border-stone-200 text-sm text-stone-700 leading-relaxed">
                    {language === 'ar'
                      ? 'مرحباً بك في مساعد اكتشف البحرين الذكي. اسألني عن المعالم التاريخية، الفنادق والمطاعم المسجلة في الدليل، الفعاليات المتاحة، أو فرص الاستثمار، وسأوجهك للأقسام المناسبة دون أي معلومات غير مؤكدة.'
                      : 'Welcome to Discover Bahrain AI Assistant. Ask me about verified landmarks, registered hotels and restaurants, current events, or investment opportunities—I rely strictly on verified site and official data.'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {quickPrompts.map((qp, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleAskAssistant(qp)}
                        className="text-start p-3 rounded-xl bg-white hover:bg-[#FDF2F4] border border-stone-200 hover:border-[#C8102E]/40 text-xs font-semibold text-stone-800 transition-colors"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-[#C8102E] text-white'
                          : 'bg-white border border-stone-200 text-stone-800 shadow-xs'
                      }`}
                    >
                      {msg.text}
                      {msg.suggestedSectionIds && msg.suggestedSectionIds.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap gap-1.5">
                          {msg.suggestedSectionIds.map((secId) => (
                            <button
                              key={secId}
                              onClick={() => {
                                onClose();
                                if (onNavigateSection) onNavigateSection(secId);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-[#C8102E] text-white text-[11px] font-bold transition-colors"
                            >
                              <span>{resolveSectionTitle(secId)}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {aiLoading && (
                <div className="bg-white border border-stone-200 rounded-2xl px-4 py-3 text-xs font-semibold text-stone-500 w-fit">
                  {language === 'ar' ? 'جاري البحث في البيانات الموثقة...' : 'Checking verified platform data...'}
                </div>
              )}

              {aiError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAssistant();
              }}
              className="p-4 border-t border-stone-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={1000}
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder={
                  language === 'ar'
                    ? 'اكتب سؤالك عن السياحة أو الدليل أو الفعاليات في البحرين...'
                    : 'Ask about Bahrain tourism, directory businesses, or events...'
                }
                className="flex-1 px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
              />
              <button
                type="submit"
                disabled={aiLoading || !inputQuery.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{language === 'ar' ? 'إرسال' : 'Ask'}</span>
              </button>
            </form>
          </div>
        ) : (
          /* Existing Structured Itinerary Tab */
          <>
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 bg-stone-50/50">
              <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block">
                  {language === 'ar' ? 'حدّد رغباتك لإنشاء البرنامج السياحي:' : 'Customize Your Travel Itinerary:'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#C8102E]" />
                      <span>{language === 'ar' ? 'عدد أيام الزيارة:' : 'Trip Duration:'}</span>
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDays(d)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all ${
                            days === d
                              ? 'bg-[#C8102E] text-white shadow-xs'
                              : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#C8102E]" />
                      <span>{language === 'ar' ? 'نوع الرحلة والاهتمام:' : 'Trip Style:'}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'family', labelAr: 'عائلي', labelEn: 'Family' },
                        { id: 'luxury', labelAr: 'فاخر', labelEn: 'Luxury' },
                        { id: 'culture', labelAr: 'تراثي وثقافي', labelEn: 'Heritage' },
                        { id: 'budget', labelAr: 'اقتصادي', labelEn: 'Budget' }
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTravelerType(t.id as typeof travelerType)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all ${
                            travelerType === t.id
                              ? 'bg-[#C8102E] text-white shadow-xs'
                              : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {language === 'ar' ? t.labelAr : t.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {itinerary.suggestedHotel && (
                <div className="bg-stone-900 text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/20">
                      <img
                        src={itinerary.suggestedHotel.image}
                        alt={itinerary.suggestedHotel.nameAr}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-amber-300 font-bold uppercase tracking-wider block">
                        {language === 'ar' ? 'الفندق المقترح للإقامة:' : 'Suggested Base Hotel:'}
                      </span>
                      <h4 className="text-base font-bold text-white">
                        {language === 'ar' ? itinerary.suggestedHotel.nameAr : itinerary.suggestedHotel.nameEn}
                      </h4>
                      <span className="text-xs text-stone-300">
                        {language === 'ar' ? itinerary.suggestedHotel.areaAr : itinerary.suggestedHotel.areaEn}
                      </span>
                    </div>
                  </div>
                  {onSelectHotel && (
                    <button
                      onClick={() => {
                        onClose();
                        onSelectHotel(itinerary.suggestedHotel);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-[#C8102E] hover:bg-[#A50D25] text-white transition-colors shrink-0"
                    >
                      {language === 'ar' ? 'عرض الفندق' : 'View Hotel'}
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-4">
                {itinerary.days.map((day) => (
                  <div
                    key={day.dayNumber}
                    className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/90 shadow-xs space-y-4"
                  >
                    <h4 className="text-base sm:text-lg font-bold font-display text-stone-900 border-b border-stone-100 pb-3">
                      {language === 'ar' ? day.titleAr : day.titleEn}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1">
                        <div className="flex items-center justify-between text-amber-900 font-bold">
                          <span>{language === 'ar' ? 'الصباح' : 'Morning'}</span>
                          <span className="font-mono text-xs">{day.morning.time}</span>
                        </div>
                        <p className="text-stone-700 font-medium">
                          {language === 'ar' ? day.morning.activityAr : day.morning.activityEn}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/70 space-y-1">
                        <div className="flex items-center justify-between text-rose-900 font-bold">
                          <span className="inline-flex items-center gap-1">
                            <UtensilsCrossed className="w-3.5 h-3.5 text-[#C8102E]" />
                            {language === 'ar' ? 'الغداء' : 'Lunch'}
                          </span>
                          <span className="font-mono text-xs">{day.lunch.time}</span>
                        </div>
                        <p className="text-stone-700 font-medium">
                          {language === 'ar' ? day.lunch.activityAr : day.lunch.activityEn}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 space-y-1">
                        <div className="flex items-center justify-between text-blue-900 font-bold">
                          <span>{language === 'ar' ? 'بعد الظهر' : 'Afternoon'}</span>
                          <span className="font-mono text-xs">{day.afternoon.time}</span>
                        </div>
                        <p className="text-stone-700 font-medium">
                          {language === 'ar' ? day.afternoon.activityAr : day.afternoon.activityEn}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200/70 space-y-1">
                        <div className="flex items-center justify-between text-purple-900 font-bold">
                          <span>{language === 'ar' ? 'المساء' : 'Evening'}</span>
                          <span className="font-mono text-xs">{day.evening.time}</span>
                        </div>
                        <p className="text-stone-700 font-medium">
                          {language === 'ar' ? day.evening.activityAr : day.evening.activityEn}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyPlan}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-800"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? (language === 'ar' ? 'تم النسخ!' : 'Copied!') : language === 'ar' ? 'نسخ الخطة' : 'Copy Plan'}</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-800"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'طباعة' : 'Print'}</span>
                </button>
              </div>
              <button
                onClick={onClose}
                className="px-6 py-2 rounded-xl text-xs font-bold text-white bg-stone-900 hover:bg-black"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
