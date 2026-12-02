/* eslint-disable @next/next/no-img-element */
export const Logo = ({ light, className = "h-6" }: { light?: boolean; className?: string }) => (
  <img src={light ? "/logo-beyaz.svg" : "/logo.svg"} alt="Pusula" className={`w-auto ${className}`} />
);
