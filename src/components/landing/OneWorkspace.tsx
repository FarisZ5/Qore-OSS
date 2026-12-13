import { Dumbbell, Users, Utensils } from 'lucide-react';

export default function OneWorkspace() {
  const features = [
    {
      icon: Dumbbell,
      title: 'Workouts',
      desc: 'Build customized training programs manually or generate intelligent starting points from client goals, training experience, and available equipment.',
    },
    {
      icon: Users,
      title: 'Clients',
      desc: 'Store client intake details, goals, training schedules, available equipment, and movement restrictions in one organized workspace.',
    },
    {
      icon: Utensils,
      title: 'Nutrition',
      desc: 'Plan daily calorie targets, macro ratios, and meal guidelines directly alongside client training programs.',
    },
  ];

  return (
    <section className="landing-section" id="workspace">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">ONE WORKSPACE</div>
          <h2 className="landing-headline">WORKOUTS, CLIENTS AND NUTRITION</h2>
          <p className="landing-subtext">
            Stop juggling spreadsheets, message threads, and separate nutrition docs. QORE brings your entire programming workflow together.
          </p>
        </div>

        <div className="workspace-grid">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="workspace-card">
                <div>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--q-acid-dim)', border: '1px solid rgba(206,255,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--q-acid)', marginBottom: '1.25rem' }}>
                    <Icon size={22} />
                  </div>
                  <h3 className="workspace-card__title">{f.title}</h3>
                  <p className="workspace-card__desc">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
