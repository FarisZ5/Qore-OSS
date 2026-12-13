export default function HowItWorks() {
  const steps = [
    {
      num: 'STEP 01',
      title: 'Add the Details',
      desc: 'Specify the training goal, experience level, weekly schedule, available equipment, and movement restrictions.',
    },
    {
      num: 'STEP 02',
      title: 'Generate or Build',
      desc: 'Generate an initial structured workout draft using AI or build the entire program manually from scratch.',
    },
    {
      num: 'STEP 03',
      title: 'Edit and Deliver',
      desc: 'Refine exercises, adjust sets and RPE, assign the plan to your client, and export a clean PDF with exercise QR codes.',
    },
  ];

  return (
    <section className="landing-section" id="how-it-works">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">SIMPLE WORKFLOW</div>
          <h2 className="landing-headline">FROM CLIENT GOAL TO COMPLETE PLAN</h2>
          <p className="landing-subtext">
            Three simple steps from initial intake to professional PDF delivery.
          </p>
        </div>

        <div className="workflow-steps">
          {steps.map((s) => (
            <div key={s.num} className="workflow-step">
              <div className="workflow-step__num">{s.num}</div>
              <h3 style={{ fontFamily: 'var(--q-font-display)', fontSize: '1.8rem', color: '#FFF', margin: '0 0 0.75rem' }}>
                {s.title}
              </h3>
              <p style={{ color: 'var(--q-gray-light)', fontSize: '0.92rem', lineHeight: '1.6', margin: 0 }}>
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
