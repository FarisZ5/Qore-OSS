import { Check, X } from 'lucide-react';

export default function ComparisonSection() {
  const withoutQore = [
    'Rebuild plans manually from scratch',
    'Copy exercises between separate documents',
    'Calculate targets and nutrition separately',
    'Keep client details in scattered folders',
    'Reformat every PDF manually',
  ];

  const withQore = [
    'Generate or build plans in one focused workspace',
    'Reuse structured workout templates',
    'Keep client information and intake details organized',
    'Plan training and nutrition together seamlessly',
    'Export clean, professional programs with QR codes',
  ];

  return (
    <section className="landing-section" id="comparison">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">EFFICIENCY MATRIX</div>
          <h2 className="landing-headline">THE FASTER WAY TO BUILD PROGRAMS</h2>
          <p className="landing-subtext">
            See how QORE transforms your daily coaching workflow.
          </p>
        </div>

        <div className="comparison-grid">
          {/* Without QORE */}
          <div className="comparison-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ fontFamily: 'var(--q-font-display)', fontSize: '1.8rem', color: 'var(--q-gray)', margin: 0, textTransform: 'uppercase' }}>
                WITHOUT QORE
              </h3>
              <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--q-gray-muted)' }}>TRADITIONAL</span>
            </div>
            <ul className="comparison-list">
              {withoutQore.map((item, idx) => (
                <li key={idx} className="comparison-item">
                  <X size={18} style={{ color: 'var(--q-gray-muted)', flexShrink: 0, marginTop: '2px' }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* With QORE */}
          <div className="comparison-card comparison-card--winner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ fontFamily: 'var(--q-font-display)', fontSize: '1.8rem', color: 'var(--q-acid)', margin: 0, textTransform: 'uppercase' }}>
                WITH QORE
              </h3>
              <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--q-acid)', fontWeight: 700 }}>ACCELERATED</span>
            </div>
            <ul className="comparison-list">
              {withQore.map((item, idx) => (
                <li key={idx} className="comparison-item">
                  <Check size={18} style={{ color: 'var(--q-acid)', flexShrink: 0, marginTop: '2px' }} />
                  <strong style={{ color: '#FFF', fontWeight: 600 }}>{item}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
