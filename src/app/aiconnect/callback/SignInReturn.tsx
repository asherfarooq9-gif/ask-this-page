'use client';

// Hands the sign-in result back to the page that opened the popup.
import { useEffect } from 'react';
import { finishSignIn } from '@tensorpass/aiconnect/callback';

export function SignInReturn() {
  useEffect(() => {
    finishSignIn();
  }, []);
  return <p className="p-6 text-sm">Signing in… You can close this window.</p>;
}
