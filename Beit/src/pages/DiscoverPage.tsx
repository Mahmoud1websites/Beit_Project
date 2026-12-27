import '../styles/discover.css';
import { SiteNav } from '../components/layout/SiteNav';
import { DiscoverBuildingsSection } from '../components/layout/DiscoverBuildingsSection';

export function DiscoverPage() {
  return (
    <div className="sub-page min-h-screen bg-[var(--ui-bg)] text-[var(--ui-text)]">
      <SiteNav />
      <main className="pt-20 pb-24 sm:pt-24 sm:pb-16">
        <DiscoverBuildingsSection />
      </main>
    </div>
  );
}
