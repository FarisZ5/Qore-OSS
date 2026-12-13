export default function CapabilityStrip() {
  const items = [
    'AI WORKOUT GENERATION',
    'WORKOUT BUILDER',
    'CLIENT PROFILES',
    'NUTRITION PLANNING',
    'PDF EXPORTS',
    'EXERCISE QR LINKS',
    'FITNESS CALCULATORS',
  ];

  return (
    <section className="ticker-strip" aria-label="QORE features summary">
      <div className="ticker-track">
        {[...items, ...items, ...items].map((item, idx) => (
          <div className="ticker-item" key={idx} aria-hidden={idx >= items.length}>
            <span style={{ color: 'var(--q-black)' }}>★</span>
            <span>{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
