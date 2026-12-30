'use client';

// Client boundary: the wallet lives in the browser, so the server cannot reach it.
import { useState } from 'react';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';
import { ProductPage } from './ProductPage';

function createClient() {
  return new AiConnect({
    // Optional. Public by design, so NEXT_PUBLIC_ is fine.
    siteKey: process.env.NEXT_PUBLIC_TENSORPASS_SITE_KEY,
    // The sign-in popup returns to this small page.
    signInCallback: '/aiconnect/callback',
  });
}

export function AskWidget() {
  // Lazy initial state: one client per page load.
  const [client] = useState(createClient);
  return (
    <AiConnectProvider client={client} locale="en">
      <ProductPage />
    </AiConnectProvider>
  );
}
