import React from 'react';
import { LegalPageLayout } from '../components/legal/LegalPageLayout';
import { cookiesContent } from '../content/legal/cookies';

export default function CookiePage() {
  return <LegalPageLayout content={cookiesContent} />;
}
