import React, { useState } from 'react';
import { TravelGuideFAQ } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { HelpCircle, ChevronDown, ChevronUp, BookOpen, CheckCircle } from 'lucide-react';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface TravelGuideSectionProps {
  faqs: TravelGuideFAQ[];
}

export const TravelGuideSection: React.FC<TravelGuideSectionProps> = ({ faqs }) => {
  const { language } = useLanguage();
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="guide" className="py-16 sm:py-20 bg-[#F4EFE4] dark:bg-[#08162E] border-b border-[#E5DEC9] dark:border-[#C59B27]/20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <SectionKicker
            label={language === 'ar' ? 'دليل السفر والأسئلة الشائعة' : 'Travel Guide & Frequently Asked Questions'}
            icon={<BookOpen className="w-4 h-4 shrink-0" />}
            align="center"
            className="mb-3"
          />
          <h2 className="text-2xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] tracking-tight">
            {language === 'ar' ? 'كل ما تود معرفته عن السياحة وزيارة البحرين' : 'Everything You Need to Know Before Visiting Bahrain'}
          </h2>
          <KhaleejiDivider className="my-4" />
          <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] leading-relaxed">
            {language === 'ar'
              ? 'إجابات شاملة وموثقة على أكثر الأسئلة بحثاً من السياح والزوار للتخطيط لرحلة لا تُنسى في مملكة البحرين.'
              : 'Detailed, authoritative answers to the most queried travel questions to help you plan your Bahrain journey.'}
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3.5">
          {faqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            const question = language === 'ar' ? faq.questionAr : faq.questionEn;
            const answer = language === 'ar' ? faq.answerAr : faq.answerEn;

            return (
              <div
                key={faq.id}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? 'border-[#C59B27]/60 bg-[#FAF7F0] dark:bg-[#0B1C38] shadow-md shadow-[#0B1D3A]/5'
                    : 'border-[#E5DEC9] dark:border-[#C59B27]/20 bg-[#FAF7F0]/90 dark:bg-[#0B1C38]/85 hover:border-[#C59B27]/45'
                }`}
              >
                <button
                  onClick={() => toggleFaq(faq.id)}
                  className="w-full p-4 sm:p-5 text-start flex items-center justify-between gap-4 font-display font-bold text-base sm:text-lg text-[#0B1D3A] dark:text-[#F5F1E8] hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors min-h-[56px]"
                  aria-expanded={isOpen}
                >
                  <span className="flex items-center gap-3">
                    <HelpCircle className="w-5 h-5 text-[#C59B27] dark:text-[#E6C567] shrink-0" />
                    <span>{question}</span>
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#5A677D] dark:text-slate-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] leading-relaxed font-sans border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/15">
                    <p>{answer}</p>
                    <div className="mt-3.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>{language === 'ar' ? 'معلومات موثقة وفق هيئة البحرين للسياحة والمعارض' : 'Verified by Bahrain Tourism & Exhibitions Authority'}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Travel Quick Tips Royal Callout */}
        <div className="mt-10 sm:mt-12 p-6 sm:p-8 bg-gradient-to-br from-[#0B1D3A] via-[#0E2448] to-[#061124] text-[#F5F1E8] rounded-3xl border border-[#C59B27]/40 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#E6C567] to-transparent" aria-hidden="true" />
          <div className="space-y-1.5 text-center sm:text-start">
            <h3 className="text-xl font-bold font-display text-[#F5F1E8]">
              {language === 'ar' ? 'هل تخطط لزيارة قريبة لمملكة البحرين؟' : 'Planning a Trip to Bahrain Soon?'}
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed font-royal-serif sm:text-base">
              {language === 'ar'
                ? 'استمتع بالضيافة الخليجية الدافئة، والتأشيرة الإلكترونية الميسرة لغالبية الجنسيات، وأفضل أوقات الزيارة بين أكتوبر وأبريل.'
                : 'Enjoy legendary Arabian hospitality, hassle-free eVisa for most nationalities, and ideal weather between October and April.'}
            </p>
          </div>
          <a
            href="https://btea.bh"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto text-center px-6 py-3 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#C8102E] hover:bg-[#A50D25] border border-[#E6C567]/35 text-white text-sm font-bold whitespace-nowrap shadow-md transition-all shrink-0"
          >
            {language === 'ar' ? 'بوابة التأشيرات والسياحة الرسمية ←' : 'Official Travel Portal →'}
          </a>
        </div>

      </div>
    </section>
  );
};
