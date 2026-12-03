export function AppFooter() {
  return (
    <footer className="w-full max-w-full overflow-x-clip border-t border-slate-200/80 mt-8 bg-white/60">
      <div className="w-full max-w-6xl xl:max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col items-center gap-4 text-center min-w-0">
        <div className="w-full max-w-sm sm:max-w-md overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
          <img
            src="/assets/aistudio/1796205383804_bd6dc665.jpg"
            alt="Available Soon - Get ready for superlingo.my.id on mobile on Google Play and App Store"
            loading="lazy"
            className="w-full h-auto block object-contain select-none"
          />
        </div>
        <p className="text-xs font-medium text-slate-500 tracking-wide">
          superlingo@2026 Powered by INDODIGITAL
        </p>
      </div>
    </footer>
  );
}
