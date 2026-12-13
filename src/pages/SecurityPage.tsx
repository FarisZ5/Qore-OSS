import React from 'react';
import { LegalPageLayout } from '../components/legal/LegalPageLayout';
import { securityContent } from '../content/legal/security';

export default function SecurityPage() {
  return <LegalPageLayout content={securityContent} />;
}
