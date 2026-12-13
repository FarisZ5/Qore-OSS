import React from 'react';
import { LegalSectionItem } from '../../content/legal/types';
import { LegalCallout } from './LegalCallout';

interface LegalSectionProps {
  key?: string;
  section: LegalSectionItem;
}

export function LegalSection({ section }: LegalSectionProps) {
  return (
    <section id={section.id} className="legal-section">
      <div className="legal-section__header">
        <span className="legal-section__num">{section.number}</span>
        <h2 className="legal-section__title">{section.title}</h2>
      </div>

      {section.plainLanguageSummary && (
        <div className="legal-section__summary">
          <span className="legal-section__summary-tag">★ IN PLAIN LANGUAGE</span>
          <p className="legal-section__summary-text">{section.plainLanguageSummary}</p>
        </div>
      )}

      <div className="legal-section__body">
        {section.paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}

        {section.bulletLists?.map((list, lIdx) => (
          <div key={lIdx} style={{ margin: '1rem 0' }}>
            {list.intro && <p style={{ fontWeight: 600, color: '#FFF' }}>{list.intro}</p>}
            <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0', listStyleType: 'disc' }}>
              {list.items.map((item, iIdx) => (
                <li key={iIdx} style={{ marginBottom: '0.4rem' }}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {section.tableData && (
          <div className="legal-table-wrap">
            <table className="legal-table" aria-label={section.title}>
              <thead>
                <tr>
                  {section.tableData.headers.map((h, hIdx) => (
                    <th key={hIdx}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.tableData.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>
                        {cIdx === 0 ? <code>{cell}</code> : cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {section.callout && (
          <LegalCallout
            title={section.callout.title}
            body={section.callout.body}
            type={section.callout.type}
          />
        )}
      </div>
    </section>
  );
}
