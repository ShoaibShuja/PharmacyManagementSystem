import { LanguageSelect } from "@/components/layout/language-select";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="absolute end-4 top-4 z-10 sm:end-6 sm:top-6">
        <LanguageSelect />
      </div>
      {children}
    </>
  );
}
