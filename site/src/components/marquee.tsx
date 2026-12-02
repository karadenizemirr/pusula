const WORDS = ["SESSİZLİK", "ODAK", "DÜZEN", "KAHVE", "DENEME", "HEDEF", "İLERLEME"];
export function Marquee() {
  const row = [...WORDS, ...WORDS];
  return (
    <div className="overflow-hidden border-y border-white/10 bg-night py-5" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-10">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="display flex items-center gap-10 text-[22px] text-white sm:text-[28px]">{w}<svg width="22" height="21" viewBox="0 0 54 52"><polygon points="27,0 54,52 36,52 27,32 18,52 0,52" fill="#FFD23F" /></svg></span>
        ))}
      </div>
    </div>
  );
}
