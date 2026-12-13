import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  ['Who is Qore built for?', 'Qore is engineered specifically for online fitness coaches, personal trainers, and physique studios who build structured workout programs for clients.'],
  ['Can I edit AI-generated programs?', 'Yes. AI creates a starting periodized workout structure based on client goals, equipment, and injuries. The coach retains 100% control to review, edit, or replace any exercise, set, or RPE.'],
  ['How do exercise video QR codes work?', 'Every PDF exported from Qore embeds dynamic QR codes next to each exercise. Clients scan the QR code with their phone camera to open a form tutorial video instantly.'],
  ['What counts as an AI credit?', 'A credit is consumed only when Qore successfully completes a program generation. Manual edits, PDF exports, and client profile updates use zero credits.'],
  ['Can I add my logo and branding?', 'Yes. Custom coach branding, custom headers, and high-density PDF exports are included on all paid tiers.'],
  ['Do clients need a Qore account?', 'No. You export finished programs as PDFs and deliver them directly through your existing coaching channels (WhatsApp, email, Notion, etc.).'],
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="landing-faq" id="faq" style={{ padding: '6rem 1rem', maxWidth: 'var(--q-max-w)', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div className="editorial-hero-eyebrow" style={{ justifyContent: 'center', marginBottom: '0.5rem' }}>
          <span>★</span> // SYSTEM KNOWLEDGE BASE
        </div>
        <h2 className="proof-title" style={{ fontSize: 'clamp(2.8rem, 6vw, 4.8rem)' }}>
          FREQUENTLY ASKED <span className="text-acid">QUESTIONS</span>
        </h2>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {faqs.map(([question, answer], index) => {
          const isOpen = index === openIndex;
          return (
            <div
              key={question}
              style={{
                background: 'var(--q-obsidian)',
                border: isOpen ? '1px solid var(--q-acid)' : '1px solid var(--q-border-dark)',
                borderRadius: '16px',
                padding: '1.25rem 1.5rem',
                transition: 'all 0.2s ease',
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: '#FFF',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span className="font-mono" style={{ color: 'var(--q-acid)', fontSize: '0.8rem', fontWeight: 700 }}>
                    0{index + 1}
                  </span>
                  <span style={{ fontSize: '1.05rem', fontWeight: 600, fontFamily: 'var(--q-font-sans)' }}>
                    {question}
                  </span>
                </div>
                <ChevronDown
                  size={18}
                  style={{
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.3s ease',
                    color: isOpen ? 'var(--q-acid)' : 'var(--q-gray)',
                  }}
                />
              </button>
              {isOpen && (
                <p style={{ margin: '1rem 0 0', paddingLeft: '2rem', color: 'var(--q-gray-light)', fontSize: '0.92rem', lineHeight: '1.6' }}>
                  {answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
