export default function AudienceSplit() {
  return (
    <section className="landing-section" id="audience">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">BUILT FOR YOUR WORKFLOW</div>
          <h2 className="landing-headline">FOR COACHES AND INDIVIDUALS</h2>
          <p className="landing-subtext">
            Whether you manage multiple online clients or construct your own personal training blocks, QORE adapts to your training requirements.
          </p>
        </div>

        <div className="audience-grid">
          {/* For Coaches */}
          <div className="audience-card">
            <div className="audience-tag">FOR COACHES</div>
            <h3 className="audience-headline">MANAGE &amp; DELIVER AT SCALE</h3>
            <p style={{ color: 'var(--q-gray-light)', fontSize: '1rem', lineHeight: '1.6', margin: 0 }}>
              Manage clients, build personalized programs, plan nutrition targets, and deliver clean, professional workout PDFs complete with exercise video QR codes.
            </p>
          </div>

          {/* For Individuals */}
          <div className="audience-card">
            <div className="audience-tag">FOR INDIVIDUALS</div>
            <h3 className="audience-headline">STRUCTURE YOUR OWN PROGRESS</h3>
            <p style={{ color: 'var(--q-gray-light)', fontSize: '1rem', lineHeight: '1.6', margin: 0 }}>
              Create a structured training plan around your personal goals, schedule, available equipment, and movement restrictions with AI assistance or manual control.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
