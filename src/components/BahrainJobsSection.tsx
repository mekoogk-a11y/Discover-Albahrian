import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Search,
  Plus,
  MapPin,
  RefreshCw,
  X,
  CheckCircle2,
  Send,
  Inbox,
  Trash2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../services/firestoreService';
import { JobApplication, JobCategory, JobEmploymentType, JobListing } from '../types';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface BahrainJobsSectionProps {
  onOpenAuthModal: () => void;
}

export const BahrainJobsSection: React.FC<BahrainJobsSectionProps> = ({ onOpenAuthModal }) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();

  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [myApps, setMyApps] = useState<JobApplication[]>([]);
  const [employerApps, setEmployerApps] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<'all' | JobCategory>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | JobEmploymentType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [appsDrawerOpen, setAppsDrawerOpen] = useState(false);

  // Create Job Modal
  const [postOpen, setPostOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [category, setCategory] = useState<JobCategory>('tech');
  const [empType, setEmpType] = useState<JobEmploymentType>('full_time');
  const [city, setCity] = useState('Manama');
  const [salaryRange, setSalaryRange] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Apply Modal
  const [applyTarget, setApplyTarget] = useState<JobListing | null>(null);
  const [appName, setAppName] = useState('');
  const [appEmail, setAppEmail] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appPortfolio, setAppPortfolio] = useState('');
  const [appLetter, setAppLetter] = useState('');
  const [appSuccess, setAppSuccess] = useState(false);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const list = await firestoreService.listJobListings().catch(() => []);
      setJobs(list);
      if (user) {
        const [mine, rec] = await Promise.all([
          firestoreService.listMyApplications().catch(() => []),
          firestoreService.listEmployerApplications().catch(() => [])
        ]);
        setMyApps(mine);
        setEmployerApps(rec);
      } else {
        setMyApps([]);
        setEmployerApps([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady) loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (profile && !appName) setAppName(profile.displayName);
    if (user?.email && !appEmail) setAppEmail(user.email);
  }, [profile, user, appName, appEmail]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((j) => {
      if (categoryFilter !== 'all' && j.category !== categoryFilter) return false;
      if (typeFilter !== 'all' && j.employmentType !== typeFilter) return false;
      if (!q) return true;
      return (
        j.titleAr.toLowerCase().includes(q) ||
        j.titleEn.toLowerCase().includes(q) ||
        j.companyName.toLowerCase().includes(q) ||
        j.cityAr.toLowerCase().includes(q) ||
        j.cityEn.toLowerCase().includes(q)
      );
    });
  }, [jobs, categoryFilter, typeFilter, searchQuery]);

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuthModal();
      return;
    }
    setFormError(null);
    try {
      await firestoreService.createJobListing({
        companyName,
        titleAr,
        titleEn,
        category,
        employmentType: empType,
        cityAr: city,
        cityEn: city,
        salaryRange,
        descriptionAr: descAr,
        descriptionEn: descEn
      });
      setCompanyName('');
      setTitleAr('');
      setTitleEn('');
      setSalaryRange('');
      setDescAr('');
      setDescEn('');
      setPostOpen(false);
      await loadJobs();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to post job');
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !applyTarget) {
      onOpenAuthModal();
      return;
    }
    setFormError(null);
    try {
      await firestoreService.submitJobApplication({
        job: applyTarget,
        applicantName: appName,
        applicantEmail: appEmail,
        applicantPhone: appPhone,
        portfolioUrl: appPortfolio,
        coverLetter: appLetter
      });
      setAppLetter('');
      setAppPortfolio('');
      setAppSuccess(true);
      await loadJobs();
      setTimeout(() => {
        setApplyTarget(null);
        setAppSuccess(false);
      }, 1500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Application error');
    }
  };

  const catLabels: Record<JobCategory, { ar: string; en: string }> = {
    tech: { ar: 'التقنية', en: 'Technology' },
    finance: { ar: 'المالية', en: 'Finance' },
    hospitality: { ar: 'الضيافة والسياحة', en: 'Hospitality' },
    engineering: { ar: 'الهندسة', en: 'Engineering' },
    sales: { ar: 'المبيعات والتسويق', en: 'Sales & Marketing' },
    healthcare: { ar: 'الرعاية الصحية', en: 'Healthcare' },
    operations: { ar: 'العمليات والإدارة', en: 'Operations' },
    other: { ar: 'أخرى', en: 'Other' }
  };

  const typeLabels: Record<JobEmploymentType, { ar: string; en: string }> = {
    full_time: { ar: 'دوام كامل', en: 'Full Time' },
    part_time: { ar: 'دوام جزئي', en: 'Part Time' },
    contract: { ar: 'عقد', en: 'Contract' },
    remote: { ar: 'عن بُعد', en: 'Remote' },
    internship: { ar: 'تدريب', en: 'Internship' }
  };

  return (
    <section
      id="jobs"
      className="py-16 sm:py-20 bg-[#F4EFE4] dark:bg-[#08162E] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'بوابة وظائف البحرين' : 'Bahrain Careers & Jobs'}
              icon={<Briefcase className="w-4 h-4 shrink-0" />}
              align="start"
              className="mb-2.5"
            />
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] tracking-tight">
              {language === 'ar'
                ? 'فرص العمل والتوظيف في مملكة البحرين'
                : 'Verified Job Openings & Talent Across Bahrain'}
            </h2>
            <KhaleejiDivider align="start" className="my-3.5" />
            <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] max-w-2xl">
              {language === 'ar'
                ? 'انشر الوظائف الشاغرة وقدّم طلبك بخصوصية تامة حيث لا يطّلع على بيانات المتقدمين سوى جهة التوظيف المعنية.'
                : 'Employers post open roles and candidates apply privately—applicant PII stays strictly locked to the hiring employer.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {user && (
              <button
                onClick={() => setAppsDrawerOpen((prev) => !prev)}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F0] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs font-bold text-[#0B1D3A] dark:text-[#F5F1E8]"
              >
                <Inbox className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>
                  {language === 'ar' ? 'طلبات التوظيف' : 'Applications'} ({myApps.length + employerApps.length})
                </span>
              </button>
            )}
            <button
              onClick={() => (user ? setPostOpen(true) : onOpenAuthModal())}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] border border-[#C59B27]/40 text-white text-xs sm:text-sm font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'ar' ? 'انشر وظيفة' : 'Post a Job'}</span>
            </button>
            <button
              onClick={loadJobs}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center p-2.5 rounded-xl bg-[#FAF7F0] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-[#0B1D3A] dark:text-[#E6C567]"
              aria-label="Refresh Jobs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Applications Drawer */}
        {appsDrawerOpen && user && (
          <div className="bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl p-5 border border-[#C59B27]/40 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <h3 className="font-bold text-sm text-[#0B1D3A] dark:text-[#F5F1E8]">
                {language === 'ar' ? 'طلباتي المقدمة' : 'My Submitted Applications'} ({myApps.length})
              </h3>
              {myApps.length === 0 ? (
                <p className="text-xs text-[#5A677D]">{language === 'ar' ? 'لم تتقدم لوظيفة بعد.' : 'None yet.'}</p>
              ) : (
                myApps.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/20 text-xs sm:text-sm">
                    <div className="font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">{a.jobTitle}</div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5 uppercase">
                      {a.status}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="font-bold text-sm text-[#0B1D3A] dark:text-[#F5F1E8]">
                {language === 'ar' ? 'طلبات المتقدمين لوظائفي' : 'Employer Candidate Inbox'} ({employerApps.length})
              </h3>
              {employerApps.length === 0 ? (
                <p className="text-xs sm:text-sm text-[#5A677D] dark:text-[#CBD5E1]">{language === 'ar' ? 'لا توجد طلبات واردة.' : 'No incoming applications.'}</p>
              ) : (
                employerApps.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/20 text-xs sm:text-sm space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">{a.applicantName}</span>
                      <select
                        value={a.status}
                        onChange={async (e) => {
                          await firestoreService.updateApplicationStatus(
                            a.id,
                            e.target.value as JobApplication['status']
                          );
                          await loadJobs();
                        }}
                        className="px-2.5 py-1 rounded border border-[#E5DEC9] dark:border-[#C59B27]/25 bg-[#F4EFE4] dark:bg-[#0B1C38] text-xs text-[#0B1D3A] dark:text-[#F5F1E8]"
                      >
                        <option value="submitted">submitted</option>
                        <option value="reviewed">reviewed</option>
                        <option value="shortlisted">shortlisted</option>
                        <option value="closed">closed</option>
                      </select>
                    </div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 break-words">
                      {a.jobTitle} · {a.applicantEmail} · {a.applicantPhone}
                    </div>
                    <p className="text-[#3D4B63] dark:text-[#CBD5E1]">{a.coverLetter}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-[#FAF7F0] dark:bg-[#0B1C38] p-3.5 rounded-2xl border border-[#E5DEC9] dark:border-[#C59B27]/25">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C889C] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'ابحث بالمسمى الوظيفي، الشركة، أو المدينة...'
                  : 'Search job title, company, or Bahrain city...'
              }
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-base sm:text-sm text-[#0B1D3A] dark:text-[#F5F1E8]"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs font-bold text-[#0B1D3A] dark:text-[#F5F1E8]"
            >
              <option value="all">{language === 'ar' ? 'كل التخصصات' : 'All Sectors'}</option>
              {(Object.keys(catLabels) as JobCategory[]).map((k) => (
                <option key={k} value={k}>
                  {language === 'ar' ? catLabels[k].ar : catLabels[k].en}
                </option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs font-bold text-[#0B1D3A] dark:text-[#F5F1E8]"
            >
              <option value="all">{language === 'ar' ? 'كل أنواع الدوام' : 'All Types'}</option>
              {(Object.keys(typeLabels) as JobEmploymentType[]).map((k) => (
                <option key={k} value={k}>
                  {language === 'ar' ? typeLabels[k].ar : typeLabels[k].en}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Jobs Grid */}
        {filtered.length === 0 ? (
          <div className="bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl p-10 text-center border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-3">
            <p className="text-base font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">
              {language === 'ar' ? 'لا توجد وظائف منشورة حالياً.' : 'No job openings posted yet.'}
            </p>
            <button
              onClick={() => (user ? setPostOpen(true) : onOpenAuthModal())}
              className="px-5 py-2.5 rounded-xl bg-[#C8102E] text-white text-xs font-bold"
            >
              {language === 'ar' ? 'انشر أول فرصة عمل في البحرين' : 'Post the First Bahrain Job'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((job) => {
              const title = language === 'ar' ? job.titleAr : job.titleEn;
              const desc = language === 'ar' ? job.descriptionAr : job.descriptionEn;
              const isOwn = user?.uid === job.employerUid;
              return (
                <article
                  key={job.id}
                  className="khaleeji-card bg-white dark:bg-[#0B1C38] rounded-3xl p-6 border border-[#E5DEC9] dark:border-[#C59B27]/25 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-[#9E7B16] dark:text-[#E6C567] uppercase tracking-wider">
                        {catLabels[job.category][language === 'ar' ? 'ar' : 'en']}
                      </span>
                      <span className="text-[#C8102E] dark:text-[#FF8A9D]">
                        {typeLabels[job.employmentType][language === 'ar' ? 'ar' : 'en']}
                      </span>
                    </div>

                    <h3 className="font-bold text-lg text-[#0B1D3A] dark:text-[#F5F1E8]">{title}</h3>
                    <div className="text-xs sm:text-sm font-bold text-[#3D4B63] dark:text-[#CBD5E1] flex items-center gap-3 flex-wrap">
                      <span>{job.companyName}</span>
                      <span className="flex items-center gap-1 text-[#5A677D] dark:text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567]" />
                        {language === 'ar' ? job.cityAr : job.cityEn}
                      </span>
                      {job.salaryRange && (
                        <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">{job.salaryRange}</span>
                      )}
                    </div>

                    <p className="text-sm text-[#3D4B63] dark:text-[#CBD5E1] leading-relaxed line-clamp-3">
                      {desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/20 flex items-center justify-between gap-2">
                    <span className="text-xs text-[#5A677D] dark:text-slate-400 tabular-nums">
                      {job.applicationsCount} {language === 'ar' ? 'متقدم' : 'applicants'}
                    </span>

                    {isOwn ? (
                      <button
                        onClick={async () => {
                          await firestoreService.updateJobStatus(job.id, 'closed');
                          await loadJobs();
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'إغلاق الوظيفة' : 'Close Role'}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => (user ? setApplyTarget(job) : onOpenAuthModal())}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'التقديم الآن' : 'Apply Now'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Post Job Modal */}
      {postOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
          onClick={() => setPostOpen(false)}
        >
          <form
            onSubmit={handlePostJob}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 my-auto max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'إعلان وظيفة جديدة' : 'Publish a Job Opening'}
              </h3>
              <button type="button" onClick={() => setPostOpen(false)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && <p className="text-sm text-rose-600 dark:text-rose-400">{formError}</p>}
            <input
              required
              minLength={2}
              maxLength={100}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={language === 'ar' ? 'اسم الشركة / الجهة' : 'Company / Organization Name'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                minLength={2}
                maxLength={140}
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder={language === 'ar' ? 'المسمى بالعربية' : 'Arabic Job Title'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                required
                minLength={2}
                maxLength={140}
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="English Job Title"
                dir="ltr"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as JobCategory)}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              >
                {(Object.keys(catLabels) as JobCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {language === 'ar' ? catLabels[k].ar : catLabels[k].en}
                  </option>
                ))}
              </select>
              <select
                value={empType}
                onChange={(e) => setEmpType(e.target.value as JobEmploymentType)}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              >
                {(Object.keys(typeLabels) as JobEmploymentType[]).map((k) => (
                  <option key={k} value={k}>
                    {language === 'ar' ? typeLabels[k].ar : typeLabels[k].en}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                minLength={2}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={language === 'ar' ? 'المدينة' : 'City'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder={language === 'ar' ? 'نطاق الراتب (اختياري)' : 'Salary Range (opt)'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>
            <textarea
              required
              minLength={10}
              maxLength={1500}
              rows={2}
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              placeholder={language === 'ar' ? 'وصف الوظيفة بالعربية (10 أحرف فأكثر)' : 'Arabic description (min 10 chars)'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <textarea
              required
              minLength={10}
              maxLength={1500}
              rows={2}
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              placeholder="English job description (min 10 chars)"
              dir="ltr"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <button type="submit" className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm">
              {language === 'ar' ? 'نشر الوظيفة' : 'Publish Job'}
            </button>
          </form>
        </div>
      )}

      {/* Apply Job Modal */}
      {applyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setApplyTarget(null)}
        >
          <form
            onSubmit={handleApply}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'تقديم طلب التوظيف' : 'Apply for Position'}
              </h3>
              <button type="button" onClick={() => setApplyTarget(null)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {appSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{language === 'ar' ? 'تم استلام طلبك بنجاح!' : 'Application submitted!'}</span>
              </div>
            ) : (
              <>
                {formError && <p className="text-sm text-rose-600 dark:text-rose-400">{formError}</p>}
                <input
                  required
                  minLength={2}
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder={language === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={appEmail}
                  onChange={(e) => setAppEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  required
                  minLength={5}
                  value={appPhone}
                  onChange={(e) => setAppPhone(e.target.value)}
                  placeholder={language === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  type="url"
                  value={appPortfolio}
                  onChange={(e) => setAppPortfolio(e.target.value)}
                  placeholder="LinkedIn / Portfolio URL (optional)"
                  dir="ltr"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <textarea
                  required
                  minLength={10}
                  maxLength={1500}
                  rows={3}
                  value={appLetter}
                  onChange={(e) => setAppLetter(e.target.value)}
                  placeholder={language === 'ar' ? 'نبذة عن خبراتك (10 أحرف فأكثر)' : 'Brief cover note & experience (min 10 chars)'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <button type="submit" className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm">
                  {language === 'ar' ? 'إرسال الطلب' : 'Submit Application'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </section>
  );
};
