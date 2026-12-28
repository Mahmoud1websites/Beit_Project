import '../styles/home.css';
import { SiteNav } from '../components/layout/SiteNav';
import { FeaturesSection } from '../components/layout/FeaturesSection';

export function FeaturesPage() {
  return (
    <div className="sub-page min-h-screen bg-[var(--ui-bg)] text-[var(--ui-text)]">
      <SiteNav />
      <main className="pt-20 pb-24 sm:pt-24 sm:pb-16">
        <FeaturesSection />
      </main>
    </div>
  );
}
