import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-40 w-full print:hidden bg-gradient-to-b from-[#071535]/55 via-[#071535]/20 to-transparent">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[74px] sm:h-[82px] flex items-center justify-center">
        <Link
          href="/"
          className="flex items-center justify-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f4b41a] rounded-lg px-2 py-1"
          aria-label="Royal Bhutan Lottery Home"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 border-[#f4b41a]/85 shrink-0 bg-[#071535]/70 shadow-md">
            <img
              src="/images/royal-bhutan-logo.jpg"
              alt="Royal Bhutan Crest"
              width={48}
              height={48}
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          </div>
          <div className="flex flex-col items-start leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
            <span className="font-heading font-bold text-xl sm:text-2xl tracking-[0.1em]">
              <span className="text-white">ROYAL </span>
              <span className="text-[#f4b41a]">BHUTAN</span>
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.34em] text-white/95 mt-1">
              Lottery
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
}
