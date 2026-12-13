import React from 'react';
import { Construction } from 'lucide-react';

// ─── Placeholder Page for unbuilt sections ───────────────────────────────────

export default function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="placeholder-page">
      <div className="dashboard-title-area">
        <h1 className="dashboard-title font-instrument">{title}</h1>
        <p className="dashboard-subtitle font-inter">{description}</p>
      </div>

      <div className="builder-card placeholder-card">
        <div className="placeholder-content">
          <Construction size={48} />
          <h2 className="placeholder-heading">Coming Soon</h2>
          <p className="placeholder-text">
            This section is under active development and will be available in the next release.
          </p>
        </div>
      </div>
    </div>
  );
}
