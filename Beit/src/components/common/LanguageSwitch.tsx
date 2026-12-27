import { Languages } from 'lucide-react';
import { useLanguage } from '../../features/i18n/useLanguage';

/** Switches the whole website between English and Arabic, and remembers it. */
export function LanguageSwitch({ onDark = false }: { onDark?: boolean }) {
  const { isRtl, toggleLang } = useLanguage();

  // The label is written in the language it switches to.
  return (
    <button
      type="button"
      className={`lang-switch${onDark ? ' lang-switch--dark' : ''}`}
      onClick={toggleLang}
      lang={isRtl ? 'en' : 'ar'}
      title={isRtl ? 'Switch to English' : 'التبديل إلى العربية'}
    >
      <Languages size={16} strokeWidth={1.75} aria-hidden="true" />
      <span>{isRtl ? 'English' : 'العربية'}</span>
    </button>
  );
}
