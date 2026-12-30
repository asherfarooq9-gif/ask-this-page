'use client';

// Shown when nothing can answer yet. Each connection state gets its own words.
import { ConnectButton, useAiConnect } from '@tensorpass/aiconnect-react';

export function ConnectCard() {
  const { client, state } = useAiConnect();

  if (state.status === 'checking') {
    return <p role="status" className="mt-4 text-sm text-slate-500">Looking for your AI Wallet…</p>;
  }

  if (state.status === 'connecting' || state.status === 'signingIn') {
    return (
      <div role="status" className="mt-4 rounded-xl bg-sky-50 p-4 text-sm">
        <p>Waiting for you to approve in the other window.</p>
        {state.status === 'signingIn' && (
          <button type="button" className="mt-2 underline" onClick={() => client.cancelSignIn()}>Cancel</button>
        )}
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl bg-sky-50 p-4 text-sm leading-6">
      {state.status === 'noWallet' ? (
        <>
          <p className="font-semibold">Connect your own AI to start</p>
          <p>This chat runs on your AI account, not ours. No AI Wallet was found yet.</p>
          <ol className="mt-2 list-decimal pl-5">
            <li>
              <a className="underline" href={client.installUrl} target="_blank" rel="noreferrer">Install AI Wallet</a>.
            </li>
            <li>Open it and connect an account, such as ChatGPT or Claude.</li>
            <li>
              <button type="button" className="underline" onClick={() => client.reloadForWallet()}>Reload this page</button>.
            </li>
          </ol>
          <p className="mt-2">No extension? The button below also offers OpenRouter sign-in.</p>
          {state.signInFailure && <p role="alert" className="mt-2 text-red-800">Sign-in did not finish. Try again.</p>}
        </>
      ) : state.status === 'error' ? (
        <p role="alert">The connection did not finish. Unlock AI Wallet, then try again.</p>
      ) : (
        <>
          <p className="font-semibold">AI Wallet found</p>
          <p>Approve this site once, and your AI answers here.</p>
        </>
      )}
      {/* Opens the SDK's connect window, which handles desktop and phone routes. */}
      <ConnectButton className="mt-3" />
    </div>
  );
}
