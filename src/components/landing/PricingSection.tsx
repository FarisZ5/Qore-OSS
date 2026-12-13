import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { BILLING_PLANS, BillingInterval, formatPrice } from '../../config/billing';
import { ROUTES, getSignupState } from '../../config/routes';
import { trackEvent } from '../../lib/analytics';
import { useComingSoon } from '../../contexts/ComingSoonContext';

function calculateAnnualSavings(monthlyPrice: number, annualPrice: number): number {
  if (monthlyPrice <= 0 || annualPrice <= 0) return 0;
  const fullAnnualPrice = monthlyPrice * 12;
  if (annualPrice >= fullAnnualPrice) return 0;
  return Math.round((1 - annualPrice / fullAnnualPrice) * 100);
}

export default function PricingSection() {
  const navigate = useNavigate();
  const { isComingSoon, openComingSoonModal } = useComingSoon();
  const [interval, setInterval] = useState<BillingInterval>('monthly');

  useEffect(() => {
    const section = document.getElementById('pricing');
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          trackEvent('pricing_viewed');
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Compute savings across plans
  const planSavings = BILLING_PLANS.map((p) =>
    calculateAnnualSavings(p.monthlyPrice, p.annualPrice)
  );
  const maxSavings = Math.max(...planSavings, 0);
  const allSavingsEqual = planSavings.every((s) => s === planSavings[0]);
  const savingsLabel = allSavingsEqual
    ? `Save ${planSavings[0]}%`
    : `Save up to ${maxSavings}%`;

  return (
    <section className="landing-section" id="pricing">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">TRANSPARENT PRICING</div>
          <h2 className="landing-headline">CHOOSE YOUR PLAN</h2>
          <p className="landing-subtext">
            Simple flat-rate pricing. Upgrade, downgrade, or cancel anytime.
          </p>

          {/* Billing Interval Toggle */}
          <div className="pricing-toggle-wrap" style={{ marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => {
                setInterval('monthly');
                trackEvent('pricing_viewed', { interval: 'monthly' });
              }}
              className={`pricing-toggle-btn ${
                interval === 'monthly' ? 'pricing-toggle-btn--active' : ''
              }`}
            >
              MONTHLY BILLING
            </button>
            <button
              type="button"
              onClick={() => {
                setInterval('annual');
                trackEvent('pricing_viewed', { interval: 'annual' });
              }}
              className={`pricing-toggle-btn ${
                interval === 'annual' ? 'pricing-toggle-btn--active' : ''
              }`}
            >
              ANNUAL BILLING {maxSavings > 0 && `(${savingsLabel.toUpperCase()})`}
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="pricing-grid">
          {BILLING_PLANS.map((plan) => {
            const price = interval === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
            const savings = calculateAnnualSavings(plan.monthlyPrice, plan.annualPrice);
            const isTrialOffer = plan.id === 'starter' && interval === 'monthly';

            let ctaText = isComingSoon ? 'Coming Soon' : `Choose ${plan.name}`;
            if (!isComingSoon && isTrialOffer) {
              ctaText = 'Start 7-Day Trial';
            }

            return (
              <div
                key={plan.id}
                className={`pricing-card ${plan.popular ? 'pricing-card--popular' : ''}`}
              >
                {plan.popular && (
                  <div className="popular-badge">
                    ★ MOST POPULAR
                  </div>
                )}

                <div>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '0.72rem',
                      color: plan.popular ? 'var(--q-acid)' : 'var(--q-gray)',
                      letterSpacing: '0.12em',
                      fontWeight: 700,
                    }}
                  >
                    {plan.name.toUpperCase()} PLAN
                  </span>

                  <div className="pricing-price-display">
                    ${formatPrice(price)}
                    <span>/{interval === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>

                  {interval === 'annual' && savings > 0 && (
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '0.72rem',
                        color: 'var(--q-acid)',
                        fontWeight: 700,
                        display: 'block',
                        marginBottom: '0.5rem',
                      }}
                    >
                      SAVE {savings}% ANNUALLY
                    </span>
                  )}

                  <p
                    style={{
                      fontSize: '0.88rem',
                      color: 'var(--q-gray-light)',
                      margin: '0 0 1.25rem',
                      lineHeight: '1.4',
                    }}
                  >
                    {plan.description}
                  </p>

                  <div
                    style={{
                      padding: '0.75rem',
                      background: 'rgba(255,255,255,0.03)',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.06)',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <div className="font-mono" style={{ fontSize: '0.75rem', color: '#FFF' }}>
                      <strong>{plan.clientLimit} ACTIVE CLIENTS</strong> · {plan.aiGenerationLimit} AI/MO
                    </div>
                  </div>

                  <ul
                    style={{
                      listStyle: 'none',
                      padding: 0,
                      margin: '0 0 2rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.85rem',
                    }}
                  >
                    {plan.features.map((feat, idx) => (
                      <li
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          fontSize: '0.88rem',
                          color: 'var(--q-gray-light)',
                        }}
                      >
                        <Check size={16} style={{ color: 'var(--q-white)', flexShrink: 0 }} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <button
                    onClick={() => {
                      if (isComingSoon) {
                        openComingSoonModal();
                        return;
                      }
                      trackEvent('primary_cta_clicked', { placement: 'pricing', plan: plan.id });
                      trackEvent('signup_started', { placement: 'pricing', plan: plan.id });
                      navigate(ROUTES.LOGIN, {
                        state: getSignupState(plan.id, interval),
                      });
                    }}
                    className={`q-btn ${plan.popular ? 'q-btn--acid' : 'q-btn--dark-pill'}`}
                    style={{ width: '100%' }}
                  >
                    {ctaText}
                  </button>

                  {isTrialOffer && (
                    <p
                      style={{
                        fontSize: '0.65rem',
                        color: 'var(--q-gray)',
                        textAlign: 'center',
                        marginTop: '0.75rem',
                        marginBot: 0,
                      }}
                    >
                      $0 today, then ${formatPrice(plan.monthlyPrice)}/month. Cancel anytime.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
