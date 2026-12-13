import { useNavigate } from 'react-router-dom';

export default function SafetyTrust() {
  const navigate = useNavigate();

  const items = [
    { title: 'AI Creates a Starting Point', desc: 'Workout and nutrition content is generated as a draft. The coach reviews and adjusts every detail before use.' },
    { title: 'Coach Reviews Every Plan', desc: 'AI output is never delivered to clients automatically. The coach is responsible for reviewing and approving all content.' },
    { title: 'Not Medical Advice', desc: 'Qore does not diagnose conditions or replace the advice of a medical professional. Content must be adapted to each individual client.' },
    { title: 'Appropriate Safeguards', desc: 'High-risk information receives appropriate safeguards. Coaches should verify exercise suitability for clients with limitations.' },
    { title: 'Manual Editing Is Free', desc: 'Manual workout editing and PDF exports do not consume AI credits. Only successful AI generations use credits.' },
    { title: 'Professional Judgment First', desc: 'Qore supports the coach\'s workflow. It does not replace professional judgment or coaching expertise.' },
  ];

  return (
    <section className="safety-trust" id="safety-trust" aria-labelledby="safety-trust-title">
      <div className="safety-trust__inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-section-tag">Responsible AI</span>
          <h2 id="safety-trust-title" className="landing-section-title">AI Speed. Coach Control.</h2>
          <p className="landing-section-subtitle" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
            Every AI-generated program is a starting point. You review, edit and approve before delivery.
          </p>
        </div>

        <div className="safety-trust__grid">
          {items.map((item, i) => (
            <div className="safety-trust__item" key={item.title}>
              <span className="safety-trust__item-marker" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div className="safety-trust__item-text">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="safety-trust__links">
          <a href="/security" onClick={(e) => { e.preventDefault(); navigate('/security'); }}>Security</a>
          <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}>Privacy</a>
          <a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }}>Terms</a>
        </div>
      </div>
    </section>
  );
}
