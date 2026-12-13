import { Star } from 'lucide-react';
import { getLocalAvatarDataUri } from '../../lib/placeholders';

const coachReviews = [
  {
    name: 'David Vance',
    role: 'Founder, Apex Performance Gym',
    image: getLocalAvatarDataUri('David Vance', 96),
    quote: 'QORE cut my program creation time from 14 hours a week down to under 30 minutes. The video QR codes on the PDFs blew my clients away.',
    metric: '+42 ATHLETES ADDED',
  },
  {
    name: 'Elena Rostova',
    role: 'Head Powerlifting Coach, Ironclad',
    image: getLocalAvatarDataUri('Elena Rostova', 96),
    quote: 'The AI Periodization engine generates structured starting points that actually make sense biologically. It’s an essential tool in my studio.',
    metric: '12 HRS SAVED / WK',
  },
  {
    name: 'Marcus Thorne',
    role: 'Physique & Bodybuilding Coach',
    image: getLocalAvatarDataUri('Marcus Thorne', 96),
    quote: 'My client retention jumped by 35% after switching to QORE’s high-density PDF exports. The level of professionalism is unmatched.',
    metric: '99.4% RETENTION',
  },
];

export default function FoundingCoach() {
  return (
    <section className="testimonials-section">
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div className="editorial-hero-eyebrow" style={{ justifyContent: 'center', marginBottom: '0.5rem' }}>
          <span>★</span> // COACH VERIFICATION
        </div>
        <h2 className="proof-title" style={{ fontSize: 'clamp(2.8rem, 6vw, 4.8rem)' }}>
          TESTED BY <span className="text-acid">ELITE COACHES</span>
        </h2>
      </div>

      <div className="testimonials-grid">
        {coachReviews.map((coach, idx) => (
          <div key={idx} className="testimonial-card">
            <div>
              <div style={{ display: 'flex', gap: '2px', color: 'var(--q-acid)', marginBottom: '1rem' }}>
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={14} fill="currentColor" />
                ))}
              </div>
              <p className="testimonial-quote">"{coach.quote}"</p>
            </div>

            <div>
              <div style={{ display: 'inline-block', background: 'rgba(206,255,0,0.1)', color: 'var(--q-acid)', fontFamily: 'var(--q-font-mono)', fontSize: '0.65rem', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: '4px', marginBottom: '1rem' }}>
                {coach.metric}
              </div>
              <div className="testimonial-author">
                <img src={coach.image} alt={coach.name} className="author-photo" />
                <div>
                  <h4 style={{ color: '#FFF', fontSize: '0.92rem', margin: 0, fontWeight: 700 }}>{coach.name}</h4>
                  <p style={{ color: 'var(--q-gray)', fontSize: '0.75rem', margin: 0, fontFamily: 'var(--q-font-mono)' }}>{coach.role}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
