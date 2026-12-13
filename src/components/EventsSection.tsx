import React, { useState, useMemo, useEffect } from 'react';
import { BahrainEvent, EventSubmission } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../services/firestoreService';
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  CalendarPlus,
  Share2,
  Plus,
  X,
  CheckCircle2
} from 'lucide-react';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface EventsSectionProps {
  events: BahrainEvent[];
  onShare: (title: string, text: string) => void;
  onOpenAuthModal?: () => void;
}

export const EventsSection: React.FC<EventsSectionProps> = ({
  events,
  onShare,
  onOpenAuthModal
}) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [approvedSubmissions, setApprovedSubmissions] = useState<EventSubmission[]>([]);
  const [proposeOpen, setProposeOpen] = useState(false);

  // Proposal form
  const [orgName, setOrgName] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [dateISO, setDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeLabel, setTimeLabel] = useState('');
  const [venueAr, setVenueAr] = useState('');
  const [venueEn, setVenueEn] = useState('');
  const [evtCategory, setEvtCategory] = useState<EventSubmission['category']>('cultural');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    firestoreService
      .listApprovedEventSubmissions()
      .then(setApprovedSubmissions)
      .catch(() => setApprovedSubmissions([]));
  }, []);

  const tabs: { id: string; labelAr: string; labelEn: string }[] = [
    { id: 'all', labelAr: 'جميع الفعاليات', labelEn: 'All Events' },
    { id: 'today', labelAr: 'فعاليات اليوم', labelEn: "Today's Events" },
    { id: 'this_week', labelAr: 'فعاليات هذا الأسبوع', labelEn: 'This Week' },
    { id: 'upcoming', labelAr: 'الفعاليات القادمة الكبرى', labelEn: 'Upcoming Highlights' }
  ];

  const filteredEvents = useMemo(() => {
    if (activeTab === 'all') return events;
    return events.filter((e) => e.category === activeTab);
  }, [events, activeTab]);

  const makeGoogleCalendarUrl = (title: string, details: string, location: string, dateStrISO: string) => {
    const startDate = dateStrISO.replace(/-/g, '') + 'T120000Z';
    const endDate = dateStrISO.replace(/-/g, '') + 'T180000Z';
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      title
    )}&dates=${startDate}/${endDate}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(
      location
    )}`;
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      if (onOpenAuthModal) onOpenAuthModal();
      return;
    }
    setSubmitError(null);
    try {
      await firestoreService.submitEventProposal({
        organizerName: orgName,
        titleAr,
        titleEn,
        dateISO,
        timeLabel,
        venueAr,
        venueEn,
        category: evtCategory,
        descriptionAr: descAr,
        descriptionEn: descEn,
        officialUrl
      });
      setSubmitSuccess(true);
      setTimeout(() => {
        setProposeOpen(false);
        setSubmitSuccess(false);
        setOrgName('');
        setTitleAr('');
        setTitleEn('');
        setDescAr('');
        setDescEn('');
      }, 1800);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit event');
    }
  };

  return (
    <section
      id="events"
      className="py-16 bg-[#F4EFE4]/55 dark:bg-[#08162E] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'أجندة فعاليات البحرين' : 'Bahrain Events & Seasons Calendar'}
              icon={<Calendar className="w-3.5 h-3.5" />}
              align="start"
              className="mb-2"
            />
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#FAF7F0] tracking-tight">
              {language === 'ar'
                ? 'فعاليات ثقافية، رياضية ومهرجانات ترفيهية'
                : 'Cultural Festivals, Grand Prix & Highlights'}
            </h2>
            <KhaleejiDivider align="start" className="my-2.5" />
            <p className="text-sm sm:text-base text-stone-600 dark:text-slate-300 max-w-2xl">
              {language === 'ar'
                ? 'تابع أحدث وأبرز الفعاليات الرسمية المعتمدة في مملكة البحرين أو اقترح إضافة فعالية لمراجعتها إدارياً.'
                : 'Stay up to date with verified seasonal celebrations and cultural festivals, or propose a Bahrain event for editorial review.'}
            </p>
          </div>

          <button
            onClick={() => (user ? setProposeOpen(true) : onOpenAuthModal?.())}
            className="self-start md:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs sm:text-sm font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'ar' ? 'أضف فعالية' : 'Submit Event'}</span>
          </button>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#C8102E] text-white shadow-xs'
                    : 'bg-white dark:bg-[#0D1E3A] border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-50'
                }`}
              >
                {language === 'ar' ? tab.labelAr : tab.labelEn}
              </button>
            );
          })}
        </div>

        {/* Verified Official Events Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredEvents.map((evt) => {
            const title = language === 'ar' ? evt.titleAr : evt.titleEn;
            const dateStr = language === 'ar' ? evt.dateStrAr : evt.dateStrEn;
            const time = language === 'ar' ? evt.timeAr : evt.timeEn;
            const venue = language === 'ar' ? evt.venueAr : evt.venueEn;
            const desc = language === 'ar' ? evt.descriptionAr : evt.descriptionEn;
            const calHref = makeGoogleCalendarUrl(title, desc, venue, evt.dateISO);

            return (
              <article
                key={evt.id}
                className="bg-white dark:bg-[#0B1C38] rounded-3xl overflow-hidden border border-[#E5DEC9] dark:border-[#C59B27]/25 shadow-xs khaleeji-card flex flex-col group"
              >
                <div className="relative aspect-16/9 overflow-hidden bg-stone-100 dark:bg-slate-900">
                  <img
                    src={evt.image}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061124]/80 via-transparent to-transparent" />

                  <div className="absolute top-3 start-3 bg-[#061124]/85 backdrop-blur-md text-[#E6C567] border border-[#E6C567]/40 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-md flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#C8102E]" />
                    <span>{dateStr}</span>
                  </div>

                  <button
                    onClick={() => onShare(title, desc)}
                    className="absolute top-3 end-3 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/50 text-white hover:bg-white hover:text-stone-900 backdrop-blur-md transition-colors"
                    aria-label="Share"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  <div className="absolute bottom-3 start-3 end-3 text-white">
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-stone-100 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="truncate">{venue}</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-xl font-bold font-display text-[#0B1D3A] dark:text-white group-hover:text-[#C8102E] dark:group-hover:text-[#E6C567] transition-colors leading-snug">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {desc}
                    </p>

                    <div className="mt-3 flex items-center gap-2 text-xs sm:text-sm text-stone-500 dark:text-slate-300 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                      <span>{time}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                    <a
                      href={calHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0B1D3A] hover:bg-[#C8102E] text-white transition-all shadow-2xs"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'إضافة إلى التقويم' : 'Add to Calendar'}</span>
                    </a>

                    <div className="flex items-center gap-2">
                      <a
                        href={evt.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-stone-800 dark:text-slate-200 transition-colors"
                      >
                        <span>{language === 'ar' ? 'الموقع الرسمي' : 'Official Page'}</span>
                        <ExternalLink className="w-3 h-3 text-stone-500 dark:text-slate-300" />
                      </a>

                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${evt.coordinates[0]},${evt.coordinates[1]}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-[#0B1D3A] text-stone-700 dark:text-slate-200 hover:text-white transition-colors"
                        title={language === 'ar' ? 'الموقع على الخريطة' : 'Map'}
                        aria-label={language === 'ar' ? 'الموقع على الخريطة' : 'Map'}
                      >
                        <MapPin className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Admin-Approved Organizer Events */}
        {approvedSubmissions.length > 0 && (
          <div className="mt-10 space-y-4">
            <h3 className="text-lg font-bold font-display text-[#0B1D3A] dark:text-[#E6C567]">
              {language === 'ar'
                ? 'فعاليات مجتمعية وتنظيمية معتمدة'
                : 'Approved Community & Organizer Events'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {approvedSubmissions.map((sub) => {
                const title = language === 'ar' ? sub.titleAr : sub.titleEn;
                const venue = language === 'ar' ? sub.venueAr : sub.venueEn;
                const desc = language === 'ar' ? sub.descriptionAr : sub.descriptionEn;
                const calHref = makeGoogleCalendarUrl(title, desc, venue, sub.dateISO);
                return (
                  <div
                    key={sub.id}
                    className="bg-white dark:bg-[#0D1E3A] rounded-2xl p-5 border border-stone-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="px-2.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                        {sub.category}
                      </span>
                      <span className="text-[#C8102E] dark:text-[#E6C567] tabular-nums">{sub.dateISO}</span>
                    </div>
                    <h4 className="font-bold text-base text-[#0B1D3A] dark:text-white">{title}</h4>
                    <p className="text-sm text-stone-600 dark:text-slate-300 line-clamp-2">{desc}</p>
                    <div className="text-xs text-stone-500 dark:text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {venue} · {sub.organizerName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-slate-800">
                      <a
                        href={calHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-[#0B1D3A] dark:text-[#E6C567] hover:underline"
                      >
                        {language === 'ar' ? '+ تقويم Google' : '+ Calendar'}
                      </a>
                      {sub.officialUrl && (
                        <a
                          href={sub.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-[#C8102E] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{language === 'ar' ? 'التفاصيل' : 'Link'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Propose Event Modal */}
      {proposeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
          onClick={() => setProposeOpen(false)}
        >
          <form
            onSubmit={handleSubmitProposal}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 my-auto max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'اقتراح فعالية للمراجعة الإدارية' : 'Submit Event Proposal'}
              </h3>
              <button type="button" onClick={() => setProposeOpen(false)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {submitSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {language === 'ar'
                    ? 'تم إرسال الفعالية بنجاح وستظهر بعد موافقة الإدارة.'
                    : 'Submitted! Your event will appear once approved by an admin.'}
                </span>
              </div>
            ) : (
              <>
                {submitError && <p className="text-sm text-rose-600 dark:text-rose-400">{submitError}</p>}
                <input
                  required
                  minLength={2}
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder={language === 'ar' ? 'الجهة المنظمة' : 'Organizer Name'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    minLength={3}
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    placeholder={language === 'ar' ? 'عنوان الفعالية بالعربية' : 'Arabic Title'}
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  />
                  <input
                    required
                    minLength={3}
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="English Title"
                    dir="ltr"
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="date"
                    required
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  />
                  <input
                    value={timeLabel}
                    onChange={(e) => setTimeLabel(e.target.value)}
                    placeholder={language === 'ar' ? 'الوقت' : 'Time'}
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  />
                  <select
                    value={evtCategory}
                    onChange={(e) => setEvtCategory(e.target.value as EventSubmission['category'])}
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  >
                    <option value="cultural">cultural</option>
                    <option value="tourism">tourism</option>
                    <option value="exhibition">exhibition</option>
                    <option value="conference">conference</option>
                    <option value="festival">festival</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    minLength={2}
                    value={venueAr}
                    onChange={(e) => setVenueAr(e.target.value)}
                    placeholder={language === 'ar' ? 'المكان بالعربية' : 'Venue (AR)'}
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  />
                  <input
                    required
                    minLength={2}
                    value={venueEn}
                    onChange={(e) => setVenueEn(e.target.value)}
                    placeholder="Venue (EN)"
                    dir="ltr"
                    className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  />
                </div>
                <textarea
                  required
                  minLength={10}
                  rows={2}
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  placeholder={language === 'ar' ? 'وصف الفعالية بالعربية (10 أحرف فأكثر)' : 'Arabic description'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <textarea
                  required
                  minLength={10}
                  rows={2}
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  placeholder="English description (min 10 chars)"
                  dir="ltr"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  type="url"
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  placeholder="Official URL (optional)"
                  dir="ltr"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <button type="submit" className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm transition-colors">
                  {language === 'ar' ? 'إرسال للموافقة' : 'Submit Event'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </section>
  );
};
