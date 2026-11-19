import React from 'react'

export default function LanguageSwitcher({ currentLang = 'en', onChangeLang, className = '' }) {
  const languages = [
    { code: 'en', label: 'English' },
    { code: 'si', label: 'සිංහල' },
    { code: 'ta', label: 'தமிழ்' }
  ]

  return (
    <div
      className={`inline-flex items-center p-0.5 sm:p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 shadow-xs shrink-0 ${className}`}
      role="group"
      aria-label="Language selection"
    >
      {languages.map((lang) => {
        const isActive = currentLang === lang.code
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => onChangeLang(lang.code)}
            className={`px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-bold rounded-lg transition-all duration-200 cursor-pointer ${
              isActive
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-black scale-102'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang.label}
          </button>
        )
      })}
    </div>
  )
}

