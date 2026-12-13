import React, { useState } from 'react';
import { Sparkles, Brain, ArrowLeft, User, Phone, BookOpen, Clock, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import fintechBayNightImg from '../assets/images/bahrain_fintech_bay_night_1797073248864.jpg';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface TechArticleTeaserSectionProps {
  onOpenArticle: () => void;
}

export const TechArticleTeaserSection: React.FC<TechArticleTeaserSectionProps> = ({
  onOpenArticle
}) => {
  const { language } = useLanguage();
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyArticleLink = () => {
    navigator.clipboard.writeText('https://discover-albahrian.vercel.app/digital-transformation-bahrain');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <section
      id="tech-article-feature"
      className="py-16 bg-gradient-to-b from-[#FAF7F0] via-[#F4EFE4]/60 to-[#FAF7F0] dark:from-[#061124] dark:via-[#0B1C38] dark:to-[#061124] border-y border-[#E5DEC9] dark:border-[#C59B27]/20 relative overflow-hidden transition-colors khaleeji-lattice-bg"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Unboxed Khaleeji Editorial Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <SectionKicker
            label={language === 'ar' ? 'دراسة وتقارير تقنية متخصصة' : 'Executive Research & Digital Vision'}
            icon={<Sparkles className="w-3.5 h-3.5" />}
          />
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-display text-[#0B1D3A] dark:text-[#FAF7F0] tracking-tight leading-snug">
            {language === 'ar' ? 'التحول الرقمي والذكاء الاصطناعي في البحرين' : 'Digital Transformation & AI in Bahrain'}
          </h2>
          <KhaleejiDivider className="pt-1 pb-1" />
          <p className="text-sm sm:text-base text-stone-700 dark:text-slate-300 font-medium max-w-2xl mx-auto leading-relaxed">
            {language === 'ar'
              ? 'قراءة استشرافية شاملة وموثقة في بنية الاقتصاد المعرفي البحريني، والحكومة الإلكترونية، ومراكز البيانات السحابية، ورؤية البحرين الاقتصادية 2030.'
              : 'A comprehensive journalistic study on Bahrain’s knowledge economy, eGovernment, cloud computing, and AI vision.'}
          </p>
        </div>

        {/* Royal Editorial Presentation Pavilion */}
        <div className="bg-white dark:bg-[#0B1C38] rounded-3xl border border-[#E5DEC9] dark:border-[#C59B27]/30 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 khaleeji-card">
          
          {/* Visual Column */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-[#061124] overflow-hidden group">
            <img
              src={fintechBayNightImg}
              alt="أبراج خليج البحرين والمرفأ المالي للمنامة ليلاً بتصميم معماري متطور"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#061124]/95 via-[#061124]/40 to-transparent flex flex-col justify-end p-6 text-[#FAF7F0]">
              <div className="inline-flex items-center gap-1.5 text-[#E6C567] text-xs font-bold uppercase tracking-wider mb-1.5">
                <Brain className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'رؤية البحرين 2030' : 'Bahrain Vision 2030'}</span>
              </div>
              <p className="text-xs sm:text-sm text-[#EFEAE0] font-medium leading-relaxed">
                {language === 'ar'
                  ? 'المنامة: عاصمة رائدة للحوسبة السحابية والتكنولوجيا المالية في الشرق الأوسط'
                  : 'Manama: Regional pioneer in cloud computing and sovereign FinTech innovation'}
              </p>
            </div>
          </div>

          {/* Editorial Content Column */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Refined Unboxed Typographic Metadata */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-[#9E7B16] dark:text-[#E6C567] tracking-wide">
                <span>الحكومة الإلكترونية</span>
                <span aria-hidden="true">·</span>
                <span>الحوسبة السحابية AWS</span>
                <span aria-hidden="true">·</span>
                <span>الأمن السيبراني</span>
                <span aria-hidden="true">·</span>
                <span>FinTech</span>
                <span className="inline-flex items-center gap-1 text-stone-500 dark:text-slate-400 font-medium ms-auto">
                  <Clock className="w-3.5 h-3.5" />
                  <span>9 دقائق قراءة</span>
                </span>
              </div>

              {/* Title */}
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-black font-display text-[#0B1D3A] dark:text-[#FAF7F0] leading-snug">
                التحول الرقمي في مملكة البحرين: الذكاء الاصطناعي والتكنولوجيا ومستقبل الاقتصاد
              </h3>

              {/* Brief Excerpt */}
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-normal">
                دراسة تحليلية توضح كيف تصدرت البحرين دول المنطقة في تطبيق سياسة «السحابة أولاً»، وبناء منظومة الحكومة الإلكترونية الشاملة، وحماية الفضاء السيبراني بقوانين عالمية متطورة، وفتح آفاق واعدة أمام رواد الأعمال والشركات الناشئة في مجالات الذكاء الاصطناعي.
              </p>

              {/* Author Attribution */}
              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-600 dark:text-slate-300 border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/20">
                <div className="flex items-center gap-2 font-bold text-[#0B1D3A] dark:text-white">
                  <User className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />
                  <span>إعداد: كمال جعفر زكريا موسى</span>
                </div>
                <a
                  href="https://wa.me/24919980435"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-semibold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span dir="ltr">00249919980435</span>
                </a>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-3 flex flex-wrap items-center gap-3">
              <button
                onClick={onOpenArticle}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0B1D3A] to-[#122B54] hover:brightness-110 dark:from-[#D4AF37] dark:to-[#B8901E] text-white dark:text-[#061124] font-bold text-sm shadow-md hover:shadow-lg transition-all"
              >
                <BookOpen className="w-4 h-4" />
                <span>قراءة المقال كاملاً بالدراسة التفصيلية</span>
                <ArrowLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              </button>

              <button
                onClick={handleCopyArticleLink}
                className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#FAF7F0] hover:bg-[#F4EFE4] dark:bg-[#061124] dark:hover:bg-[#10264C] text-[#0B1D3A] dark:text-[#FAF7F0] border border-[#E5DEC9] dark:border-[#C59B27]/30 font-semibold text-xs sm:text-sm transition-colors"
                title="نسخ الرابط المباشر للمقال"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-300">تم نسخ الرابط!</span>
                  </>
                ) : (
                  <span>مشاركة الرابط</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
