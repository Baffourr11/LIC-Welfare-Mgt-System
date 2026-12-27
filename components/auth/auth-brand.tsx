import Image from "next/image";

export function AuthBrand({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Image src="/LIC-logo.svg" alt="Faith Chapel Welfare" width={48} height={48} className="shrink-0" />
      <span className="text-base font-semibold leading-tight">
        Faith Chapel
        <br />
        Welfare
      </span>
    </div>
  );
}
