import React from 'react';
import { LegalPageLayout } from '../components/legal/LegalPageLayout';
import { privacyContent } from '../content/legal/privacy';

export default function PrivacyPage() {
  return <LegalPageLayout content={privacyContent} />;
}
