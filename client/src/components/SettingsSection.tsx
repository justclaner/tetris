import type { ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}

const SettingsSection = ({ title, children }: SettingsSectionProps) => {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="section-label">{title}</h2>
      {children}
    </section>
  );
};

export default SettingsSection;
