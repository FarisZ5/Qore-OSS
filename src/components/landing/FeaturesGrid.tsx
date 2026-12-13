import { Users, Sliders, Utensils, QrCode } from 'lucide-react';

export default function FeaturesGrid() {
  const features = [
    {
      icon: Users,
      title: 'Client Profiles',
      desc: 'Keep goals, schedules, available equipment, and movement restrictions organized in one focused dashboard.',
    },
    {
      icon: Sliders,
      title: 'Flexible Workout Engine',
      desc: 'Combine AI generation speed with manual coach precision to adjust exercises, sets, reps, and RPE effort.',
    },
    {
      icon: Utensils,
      title: 'Integrated Nutrition Planning',
      desc: 'Set daily calorie targets, macro ratios, and meal guidelines directly alongside training plans.',
    },
    {
      icon: QrCode,
      title: 'Video QR Tutorial Links',
      desc: 'Embed scannable QR codes on exported PDFs so clients can verify exercise form on their phones instantly.',
    },
  ];

  return (
    <section className="landing-section" id="features">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">CORE CAPABILITIES</div>
          <h2 className="landing-headline">EVERYTHING YOU NEED TO BUILD BETTER PLANS</h2>
          <p className="landing-subtext">
            Focused features engineered to streamline workout programming and client delivery.
          </p>
        </div>

        <div className="features-grid">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="feature-card">
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--q-white)', marginBottom: '1.25rem' }}>
                  <Icon size={20} />
                </div>
                <h3 className="feature-card__title">{f.title}</h3>
                <p style={{ color: 'var(--q-gray-light)', fontSize: '0.92rem', lineHeight: '1.6', margin: 0 }}>
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
