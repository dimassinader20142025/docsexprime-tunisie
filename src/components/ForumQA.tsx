import React, { useState, useEffect } from 'react';
import { useSyncExternalStore } from 'react';
import { Send, HelpCircle, CheckCircle, User, Calendar, MessageCircle, AlertCircle } from 'lucide-react';
import { Language, CrisisDetectionResult, DirectoryStructureType, QAPair } from '../types';
import { translations } from '../data/translations';
import { detectCrisisProtocol } from '../utils/crisisProtocol';
import { getQuestionsSnapshot, refreshQuestions, subscribeQuestions } from '../utils/resources';
import CrisisBanner from './CrisisBanner';

interface ForumQAProps {
  language: Language;
  initialQuestionId?: string | null;
  onClearInitialQuestion?: () => void;
  onOpenDirectory?: (type?: DirectoryStructureType) => void;
}

export default function ForumQA({
  language,
  initialQuestionId,
  onClearInitialQuestion,
  onOpenDirectory,
}: ForumQAProps) {
  const questions = useSyncExternalStore(subscribeQuestions, getQuestionsSnapshot, getQuestionsSnapshot);
  const [questionText, setQuestionText] = useState('');
  const [authorAge, setAuthorAge] = useState<number | ''>('');
  const [authorGender, setAuthorGender] = useState('non_precise');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'answered' | 'unanswered'>('answered');
  const [error, setError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submittedCrisis, setSubmittedCrisis] = useState<CrisisDetectionResult | null>(null);

  const liveCrisis = questionText.trim() ? detectCrisisProtocol(questionText) : null;
  const activeCrisis =
    liveCrisis?.triggered ? liveCrisis : submittedCrisis?.triggered ? submittedCrisis : null;

  const fetchQuestions = async () => {
    await refreshQuestions();
  };

  useEffect(() => {
    if (initialQuestionId && questions.length > 0) {
      const q = questions.find(item => item.id === initialQuestionId);
      if (q) {
        if (q.answer) {
          setActiveTab('answered');
        } else {
          setActiveTab('unanswered');
        }
        // Scroll to element after state change
        setTimeout(() => {
          const element = document.getElementById(`qa-card-${initialQuestionId}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ring-4', 'ring-indigo-500/50', 'border-indigo-500', 'bg-indigo-50/10');
            setTimeout(() => {
              element.classList.remove('ring-4', 'ring-indigo-500/50', 'border-indigo-500', 'bg-indigo-50/10');
            }, 3000);
          }
        }, 300);
      }
      if (onClearInitialQuestion) {
        onClearInitialQuestion();
      }
    }
  }, [initialQuestionId, questions, onClearInitialQuestion]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    const detection = detectCrisisProtocol(questionText);
    setIsSubmitting(true);
    setError(null);
    setSubmitSuccess(null);

    try {
      const response = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText,
          language: language,
          authorAge: authorAge || undefined,
          authorGender: authorGender !== 'non_precise' ? authorGender : undefined
        })
      });

      if (response.ok) {
        setSubmittedCrisis(detection.triggered ? detection : null);
        setQuestionText('');
        setAuthorAge('');
        setAuthorGender('non_precise');
        await fetchQuestions().catch(() => undefined);
        setActiveTab('unanswered');
        setSubmitSuccess(
          language === 'fr'
            ? "Votre question a été soumise. Elle apparaîtra dans le forum après validation clinique."
            : language === 'ar'
            ? "تم إرسال سؤالك. سيظهر في المنتدى بعد المراجعة السريرية."
            : "Your question has been submitted. It will appear in the forum after clinical review."
        );
      } else {
        throw new Error('Failed to submit question');
      }
    } catch (err) {
      setSubmittedCrisis(detection.triggered ? detection : null);
      setError(
        language === 'fr'
          ? "Erreur de soumission (vérifiez votre connexion internet)."
          : language === 'ar'
          ? "فشل الإرسال (تحقق من الاتصال بالإنترنت)."
          : "Submission failed (please check your internet connection)."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const answeredList = questions.filter(q => q.answer);
  const unansweredList = questions.filter(q => !q.answer);

  const getGenderLabel = (g?: string) => {
    if (!g) return '';
    const labels: Record<string, Record<Language, string>> = {
      homme: { fr: 'Homme', ar: 'شاب', en: 'Male' },
      femme: { fr: 'Femme', ar: 'شابة', en: 'Female' },
      autre: { fr: 'Autre', ar: 'آخر', en: 'Other' }
    };
    return labels[g]?.[language] || '';
  };

  const getAuthorLabel = (qa: QAPair) => {
    const anonymous = language === 'fr' ? 'Anonyme' : language === 'ar' ? 'مجهول' : 'Anonymous';
    const age = qa.authorAge
      ? `, ${qa.authorAge} ${language === 'fr' ? 'ans' : language === 'ar' ? 'سنة' : 'years'}`
      : '';
    const gender = qa.authorGender ? ` (${getGenderLabel(qa.authorGender)})` : '';
    return `${anonymous}${age}${gender}`;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Disclaimer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-4 shadow-sm">
        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl h-fit">
          <AlertCircle size={24} />
        </div>
        <div>
          <h4 className="font-semibold text-slate-800">
            {language === 'fr' ? 'Confidentialité et anonymat' : language === 'ar' ? 'الخصوصية والسرية' : 'Privacy and anonymity'}
          </h4>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            {language === 'fr'
              ? "Aucun compte n'est requis. N'indiquez ni nom ni information permettant de vous identifier. Votre question et les réponses peuvent être visibles publiquement. Les données techniques nécessaires à l'hébergement et à la sécurité peuvent être traitées par les services de la plateforme."
              : language === 'ar'
              ? "لا يلزم إنشاء حساب. لا تذكر اسمك أو أي معلومات تمكن من التعرف عليك. قد يكون سؤالك والإجابات مرئيين للعامة. قد تعالج خدمات المنصة البيانات التقنية اللازمة للاستضافة والأمان."
              : "No account is required. Do not include your name or identifying details. Questions and answers may be publicly visible. Technical data needed for hosting and security may be processed by platform services."}
          </p>
        </div>
      </div>

      {/* Form Submission */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h3 className="text-lg font-display font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <HelpCircle className="text-indigo-600" />
          {translations[language].askAnonymously}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder={translations[language].questionPlaceholder}
            required
            maxLength={4000}
            rows={3}
            className="w-full bg-white border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none text-slate-800 rounded-xl px-4 py-3 text-sm transition-all"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="question-author-age" className="block text-xs font-medium text-slate-500 mb-1">
                {language === 'fr' ? 'Âge (Optionnel)' : language === 'ar' ? 'العمر (اختياري)' : 'Age (Optional)'}
              </label>
              <input
                id="question-author-age"
                type="number"
                min="10"
                max="99"
                value={authorAge}
                onChange={(e) => setAuthorAge(e.target.value ? parseInt(e.target.value) : '')}
                placeholder={language === 'fr' ? 'Ex : 18' : language === 'ar' ? 'مثال: 18' : 'e.g. 18'}
                className="w-full bg-white border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none text-slate-800 rounded-xl px-4 py-2 text-sm transition-all"
              />
            </div>
            <div>
              <label htmlFor="question-author-gender" className="block text-xs font-medium text-slate-500 mb-1">
                {language === 'fr' ? 'Identité de genre (Optionnel)' : language === 'ar' ? 'الجنس (اختياري)' : 'Gender (Optional)'}
              </label>
              <select
                id="question-author-gender"
                value={authorGender}
                onChange={(e) => setAuthorGender(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 focus:outline-none text-slate-750 rounded-xl px-4 py-2 text-sm transition-all"
              >
                <option value="non_precise">
                  {language === 'fr' ? 'Préfère ne pas préciser' : language === 'ar' ? 'يفضل عدم التحديد' : 'Prefer not to say'}
                </option>
                <option value="femme">
                  {language === 'fr' ? 'Femme / Fille' : language === 'ar' ? 'شابة / فتاة' : 'Female / Girl'}
                </option>
                <option value="homme">
                  {language === 'fr' ? 'Homme / Garçon' : language === 'ar' ? 'شاب / فتى' : 'Male / Boy'}
                </option>
                <option value="autre">
                  {language === 'fr' ? 'Autre' : language === 'ar' ? 'آخر' : 'Other'}
                </option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={!questionText.trim() || isSubmitting}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition-all shadow-md shadow-indigo-100 flex items-center gap-2"
            >
              <Send size={16} />
              {isSubmitting
                ? (language === 'fr' ? 'Envoi...' : language === 'ar' ? 'جاري الإرسال...' : 'Submitting...')
                : translations[language].submitQuestion}
            </button>
          </div>
          {error && <p role="alert" className="text-xs text-rose-600 font-medium">{error}</p>}
          {submitSuccess && (
            <div role="status" aria-live="polite" className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium">
              {submitSuccess}
            </div>
          )}
        </form>
      </div>

      {activeCrisis?.triggered && activeCrisis.category && (
        <CrisisBanner
          language={language}
          category={activeCrisis.category}
          onOpenDirectory={onOpenDirectory}
        />
      )}

      {/* Q&A Tabs */}
      <div className="space-y-4">
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('answered')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'answered'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {translations[language].answeredQuestions} ({answeredList.length})
          </button>
          <button
            onClick={() => setActiveTab('unanswered')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'unanswered'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {translations[language].unansweredQuestions} ({unansweredList.length})
          </button>
        </div>

        {activeTab === 'answered' ? (
          answeredList.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              {language === 'fr' ? "Aucune question répondue pour le moment." : language === 'ar' ? "لا توجد أسئلة تمت الإجابة عنها بعد." : "No answered questions yet."}
            </div>
          ) : (
            <div className="space-y-4">
              {answeredList.map((qa) => (
                <div key={qa.id} id={`qa-card-${qa.id}`} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm transition-all duration-500">
                  {/* User Question */}
                  <div className="flex gap-3">
                    <div className="p-2 bg-slate-50 text-indigo-600 rounded-lg h-fit border border-slate-100">
                      <HelpCircle size={18} />
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-semibold bg-slate-50 text-slate-600 px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-slate-100">
                          <User size={10} />
                          {getAuthorLabel(qa)}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar size={10} />
                          {new Date(qa.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-[15px] font-medium text-slate-900 leading-relaxed pt-1">{qa.question}</p>
                    </div>
                  </div>

                  {/* Clinician Answer */}
                  <div className="flex gap-3 pl-4 md:pl-8 border-l-2 border-indigo-200 pt-2">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg h-fit">
                      <MessageCircle size={18} />
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-indigo-100/50">
                          <CheckCircle size={10} />
                          Sexologue Clinicien
                        </span>
                        {qa.answeredAt && (
                          <span className="text-[10px] text-slate-450">
                            {new Date(qa.answeredAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <p className="text-[14px] text-slate-700 leading-relaxed whitespace-pre-wrap pt-1">{qa.answer}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          unansweredList.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              {language === 'fr' 
                ? "Aucune question en attente. Tout est traité !"
                : language === 'ar'
                ? "لا توجد أسئلة في الانتظار حالياً. تم الرد على الجميع!"
                : "No questions are currently waiting for an answer."}
            </div>
          ) : (
            <div className="space-y-4">
              {unansweredList.map((qa) => (
                <div key={qa.id} id={`qa-card-${qa.id}`} className="bg-white border border-slate-200 rounded-2xl p-5 flex gap-3 shadow-sm transition-all duration-500">
                  <div className="p-2 bg-slate-50 text-slate-400 rounded-lg h-fit animate-pulse border border-slate-100">
                    <HelpCircle size={18} />
                  </div>
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold bg-slate-50 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-100">
                        {getAuthorLabel(qa)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(qa.createdAt).toLocaleDateString()}
                      </span>
                      <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                        {language === 'fr' ? 'En attente' : language === 'ar' ? 'في الانتظار' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-[15px] text-slate-500 leading-relaxed pt-1 italic">"{qa.question}"</p>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
