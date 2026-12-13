import { useState } from 'react';
import { Download, FileText, QrCode } from 'lucide-react';

export default function PDFShowcase() {
  const [downloading, setDownloading] = useState(false);

  const handleSample = async () => {
    setDownloading(true);
    try {
      const { downloadSamplePlan } = await import('../../lib/samplePlan');
      await downloadSamplePlan();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="landing-section" id="pdf-output">
      <div className="landing-container">
        <div className="pdf-card-box">
          {/* Left Copy */}
          <div>
            <div className="landing-eyebrow">PROFESSIONAL OUTPUT</div>
            <h2 className="landing-headline" style={{ fontSize: 'clamp(2.5rem, 5.5vw, 4.2rem)' }}>
              PROFESSIONAL PLANS. <br />
              <span className="text-acid">READY TO DELIVER.</span>
            </h2>
            <p className="landing-subtext" style={{ margin: '0 0 2rem' }}>
              Export clear workout PDFs with your coach name, structured exercises, training notes, and exercise tutorial QR links.
            </p>

            <button
              type="button"
              className="q-btn q-btn--acid"
              onClick={handleSample}
              disabled={downloading}
            >
              <Download size={18} />
              {downloading ? 'Preparing Sample…' : 'See a Sample Plan'}
            </button>
          </div>

          {/* Right PDF Preview Frame */}
          <div className="showcase-preview-frame">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={18} style={{ color: 'var(--q-acid)' }} />
                <strong style={{ fontFamily: 'var(--q-font-display)', fontSize: '1.4rem', color: '#FFF', letterSpacing: '0.04em' }}>
                  QORE PDF EXPORT
                </strong>
              </div>
              <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--q-acid)', background: 'var(--q-acid-dim)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                READY TO PRINT
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--q-gray)' }}>COACH / CLIENT:</span>
                <strong style={{ color: '#FFF' }}>Alex Carter / Maya Chen</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--q-gray)' }}>PROGRAM BLOCK:</span>
                <strong style={{ color: 'var(--q-acid)' }}>Strength Foundation · Day 1</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--q-gray)' }}>TUTORIAL QR CODES:</span>
                <strong style={{ color: '#FFF', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <QrCode size={12} /> Embedded Links
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
