import React from 'react';
import { WifiOff } from 'lucide-react';
import { Language } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  language: Language;
}

export default function OfflineIndicator({ language }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  const text =
    language === 'ar'
      ? 'أنت غير متصل. قد تبقى المحتويات المحمّلة أو المخزنة مؤقتاً متاحة، لكن المحادثة والإرسال والتحديثات تتطلب اتصالاً.'
      : language === 'en'
      ? 'You are offline. Previously loaded or cached content may remain available, but chat, submissions, and updates require a connection.'
      : 'Vous êtes hors ligne. Les contenus déjà chargés ou mis en cache peuvent rester disponibles, mais la discussion, les envois et les mises à jour nécessitent une connexion.';

  return (
    <div
      role="status"
      aria-live="polite"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-amber-900 text-xs font-semibold flex items-center justify-center gap-2"
    >
      <WifiOff size={14} className="text-amber-700 shrink-0" />
      <span>{text}</span>
    </div>
  );
}
