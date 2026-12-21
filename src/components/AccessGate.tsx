import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
  clearAccessSession,
  getAccessToken,
  setAccessToken,
  setUnauthorizedHandler,
  type AccessRole,
} from '../lib/accessAuth';

interface AccessGateProps {
  children: React.ReactNode;
}

type GateStatus = 'loading' | 'setup' | 'locked' | 'unlocked';

export function AccessGate({ children }: AccessGateProps) {
  const [status, setStatus] = useState<GateStatus>('loading');
  const [ownerMode, setOwnerMode] = useState(false);
  const [visitorConfigured, setVisitorConfigured] = useState(true);
  const [ownerConfigured, setOwnerConfigured] = useState(false);
  const [serverReachable, setServerReachable] = useState(true);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  // Visitor access key state
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Separate owner key state
  const [ownerKeyInput, setOwnerKeyInput] = useState('');
  const [showOwnerKey, setShowOwnerKey] = useState(false);
  const [ownerSubmitting, setOwnerSubmitting] = useState(false);
  const [ownerErrorMsg, setOwnerErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setUnauthorizedHandler((message?: string) => {
      clearAccessSession();
      setSessionExpiresAt(null);
      setOwnerMode(false);
      setStatus('locked');
      setErrorMsg(message ?? null);
      setOwnerErrorMsg(null);
    });

    // Keep saved theme synced for when the app unlocks
    try {
      const savedRaw = localStorage.getItem('roblox_simulator_state_v1');
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as {
          profile?: { theme?: string; profileTheme?: string };
        };
        if (parsed.profile?.theme === 'dark') {
          document.documentElement.classList.add('dark');
        }
        if (parsed.profile?.profileTheme) {
          document.documentElement.dataset.appTheme = parsed.profile.profileTheme;
        }
      }
    } catch {
      // Ignore storage read errors
    }

    let cancelled = false;
    const token = getAccessToken();
    fetch('/api/access/status', {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            configured?: boolean;
            ownerConfigured?: boolean;
            unlocked?: boolean;
            role?: AccessRole | null;
            expiresAt?: number | null;
          } | null,
        ) => {
          if (cancelled) return;
          if (!data) {
            setServerReachable(false);
            setOwnerConfigured(false);
            setVisitorConfigured(false);
            setErrorMsg('Unable to reach the key server. Check your deployment and try again.');
            setOwnerErrorMsg('Unable to reach the key server. Check your deployment and try again.');
            setStatus('locked');
            return;
          }
          setServerReachable(true);
          setVisitorConfigured(Boolean(data.configured));
          setOwnerConfigured(Boolean(data.ownerConfigured));
          if (data.unlocked) {
            const nextExp = typeof data.expiresAt === 'number' ? data.expiresAt : null;
            if (token && data.role) {
              setAccessToken(token, data.role, nextExp);
            }
            setSessionExpiresAt(nextExp);
            setStatus('unlocked');
          } else if (!data.configured && !data.ownerConfigured) {
            setStatus('setup');
          } else {
            setStatus('locked');
          }
        },
      )
      .catch(() => {
        if (!cancelled) {
          setServerReachable(false);
          setOwnerConfigured(false);
          setVisitorConfigured(false);
          setErrorMsg('Unable to reach the key server. Check your deployment and try again.');
          setOwnerErrorMsg('Unable to reach the key server. Check your deployment and try again.');
          setStatus('locked');
        }
      });

    return () => {
      cancelled = true;
      setUnauthorizedHandler(null);
    };
  }, []);

  // Automatically lock the app the moment a timed key expires
  useEffect(() => {
    if (status !== 'unlocked' || sessionExpiresAt === null) return;

    const MAX_TIMEOUT_MS = 2_147_483_647;
    let timerId: number | undefined;

    const expireNow = () => {
      clearAccessSession();
      setSessionExpiresAt(null);
      setOwnerMode(false);
      setStatus('locked');
      setErrorMsg('Your key has expired. Enter a valid key to continue.');
      setOwnerErrorMsg(null);
    };

    const scheduleCheck = () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      const remaining = sessionExpiresAt - Date.now();
      if (remaining <= 0) {
        expireNow();
        return;
      }
      timerId = window.setTimeout(scheduleCheck, Math.min(remaining + 250, MAX_TIMEOUT_MS));
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        scheduleCheck();
      }
    };

    scheduleCheck();
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [status, sessionExpiresAt]);

  const handlePaste = async (target: 'visitor' | 'owner') => {
    try {
      if (!navigator.clipboard?.readText) {
        const msg = 'Clipboard paste is not available in this browser.';
        if (target === 'owner') setOwnerErrorMsg(msg);
        else setErrorMsg(msg);
        return;
      }
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) return;
      if (target === 'owner') {
        setOwnerKeyInput(text);
        setOwnerErrorMsg(null);
      } else {
        setKeyInput(text);
        setErrorMsg(null);
      }
    } catch {
      const msg = 'Allow clipboard access or paste directly into the field.';
      if (target === 'owner') setOwnerErrorMsg(msg);
      else setErrorMsg(msg);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = keyInput.trim();
    const cleanOwnerKey = ownerKeyInput.trim();

    if (cleanKey.length < 4) {
      setErrorMsg('Choose an access key that is at least 4 characters long.');
      return;
    }
    if (!ownerMode) {
      setOwnerMode(true);
      setOwnerErrorMsg('Now create a different private owner key.');
      window.setTimeout(() => document.getElementById('owner-key-setup')?.focus(), 0);
      return;
    }
    if (cleanOwnerKey.length < 4) {
      setOwnerErrorMsg('Choose an owner key that is at least 4 characters long.');
      return;
    }
    if (cleanKey === cleanOwnerKey) {
      setOwnerErrorMsg('Owner key must be different from the access key.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setOwnerErrorMsg(null);
    try {
      const res = await fetch('/api/access/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: cleanKey, ownerKey: cleanOwnerKey }),
      });
      const data = (await res.json()) as {
        token?: string;
        role?: AccessRole;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setErrorMsg(data.error ?? 'Could not save your keys.');
        if (res.status === 409) {
          setStatus('locked');
        }
        return;
      }
      setAccessToken(data.token, data.role ?? 'owner', null);
      setSessionExpiresAt(null);
      setVisitorConfigured(true);
      setOwnerConfigured(true);
      setKeyInput('');
      setOwnerKeyInput('');
      setStatus('unlocked');
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = keyInput.trim();
    if (!clean) {
      setErrorMsg('Enter your access key.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setOwnerErrorMsg(null);
    try {
      const res = await fetch('/api/access/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: clean }),
      });
      const data = (await res.json()) as {
        token?: string;
        role?: AccessRole;
        expiresAt?: number | null;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setErrorMsg(data.error ?? 'Invalid access key.');
        return;
      }
      const nextExp = typeof data.expiresAt === 'number' ? data.expiresAt : null;
      setAccessToken(data.token, data.role ?? 'visitor', nextExp);
      setSessionExpiresAt(nextExp);
      setKeyInput('');
      setOwnerKeyInput('');
      setStatus('unlocked');
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ownerKeyInput.trim();
    if (!clean) {
      setOwnerErrorMsg('Enter your secret owner key.');
      return;
    }

    setOwnerSubmitting(true);
    setOwnerErrorMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/access/verify-owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: clean }),
      });
      const data = (await res.json()) as {
        token?: string;
        role?: AccessRole;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setOwnerErrorMsg(data.error ?? 'Invalid owner key.');
        return;
      }
      setAccessToken(data.token, data.role ?? 'owner', null);
      setSessionExpiresAt(null);
      setKeyInput('');
      setOwnerKeyInput('');
      setStatus('unlocked');
    } catch {
      setOwnerErrorMsg('Network error. Please try again.');
    } finally {
      setOwnerSubmitting(false);
    }
  };

  if (status === 'unlocked') {
    return <>{children}</>;
  }

  return (
    <div
      data-key-system="true"
      className="min-h-screen flex flex-col justify-between bg-[#F4F8FF] text-slate-900 bg-[linear-gradient(to_right,rgba(37,99,235,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(37,99,235,0.06)_1px,transparent_1px)] bg-[size:42px_42px]"
    >
      {/* Main centered card */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="relative w-full max-w-[440px] rounded-[24px] bg-white border border-blue-100 shadow-[0_24px_70px_rgba(37,99,235,0.12)] overflow-hidden">
          {/* Crisp blue top accent bar */}
          <div
            className={`h-[4px] w-full ${
              ownerMode && status === 'locked'
                ? 'bg-gradient-to-r from-blue-800 via-blue-600 to-sky-500'
                : 'bg-gradient-to-r from-blue-600 via-blue-500 to-sky-400'
            }`}
          />

          <div className="p-6 sm:p-8 space-y-6">
            {/* Step Header Row */}
            <div className="flex items-center justify-between pb-4 border-b border-blue-100">
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shadow-[0_4px_14px_rgba(37,99,235,0.35)]">
                  {status === 'setup' ? <ShieldCheck className="w-3.5 h-3.5" /> : '1'}
                </span>
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  {status === 'loading'
                    ? 'Checking Access'
                    : status === 'setup'
                      ? 'Configure Keys'
                      : ownerMode
                        ? 'Owner Access'
                        : 'Verify Key'}
                </span>
              </div>

              {status === 'locked' && ownerMode && (
                <button
                  type="button"
                  onClick={() => {
                    setOwnerMode(false);
                    setOwnerErrorMsg(null);
                    setErrorMsg(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}
            </div>

            {status === 'loading' ? (
              <div className="py-8 space-y-4">
                <div className="h-7 w-48 mx-auto rounded-lg bg-blue-50 animate-pulse" />
                <div className="h-12 w-full rounded-xl bg-blue-50 animate-pulse" />
                <div className="h-12 w-full rounded-xl bg-blue-50 animate-pulse" />
              </div>
            ) : status === 'setup' ? (
              <form onSubmit={handleSetup} className="space-y-5">
                <div className="text-center space-y-1.5">
                  <h1 className="font-display font-extrabold text-2xl tracking-tight text-slate-900">
                    Create Access Keys
                  </h1>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Set a visitor key and a different private owner key to lock this site.
                  </p>
                </div>

                {/* Visitor Key Setup */}
                <div className="space-y-2.5">
                  <label
                    htmlFor="access-key-setup"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Visitor Access Key
                  </label>
                  <div className="relative">
                    <input
                      id="access-key-setup"
                      type={showKey ? 'text' : 'password'}
                      autoFocus
                      autoComplete="off"
                      value={keyInput}
                      onChange={(e) => {
                        setKeyInput(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder="Enter Visitor Key..."
                      className="w-full h-12 pl-4 pr-11 rounded-xl bg-[#F8FBFF] border border-blue-200 focus:border-blue-600 focus:shadow-[0_0_0_3px_rgba(37,99,235,0.14)] font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? 'Hide access key' : 'Show access key'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-700 p-1 transition-colors"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errorMsg && (
                    <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
                  )}
                </div>

                {/* Owner Key Setup (hidden until bottom-right Owner button is clicked) */}
                {ownerMode && (
                  <div className="space-y-2.5 pt-2 border-t border-blue-100">
                    <label
                      htmlFor="owner-key-setup"
                      className="block text-xs font-semibold text-blue-700"
                    >
                      Private Owner Key (Must be different)
                    </label>
                    <div className="relative">
                      <input
                        id="owner-key-setup"
                        type={showOwnerKey ? 'text' : 'password'}
                        autoComplete="off"
                        value={ownerKeyInput}
                        onChange={(e) => {
                          setOwnerKeyInput(e.target.value);
                          setOwnerErrorMsg(null);
                        }}
                        placeholder="Enter Owner Key..."
                        className="w-full h-12 pl-4 pr-11 rounded-xl bg-[#F8FBFF] border border-blue-300 focus:border-blue-700 focus:shadow-[0_0_0_3px_rgba(29,78,216,0.16)] font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowOwnerKey((prev) => !prev)}
                        aria-label={showOwnerKey ? 'Hide owner key' : 'Show owner key'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-700 p-1 transition-colors"
                      >
                        {showOwnerKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {ownerErrorMsg && (
                      <p className="text-xs font-medium text-rose-600">{ownerErrorMsg}</p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 text-white font-display font-bold text-sm shadow-[0_8px_24px_rgba(37,99,235,0.28)] transition-all inline-flex items-center justify-center gap-2"
                >
                  {submitting ? 'Saving Keys...' : 'Save Keys & Unlock'}
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            ) : ownerMode ? (
              <form onSubmit={handleUnlockOwner} className="space-y-6 pt-2 pb-1">
                <div className="text-center space-y-2">
                  <h1 className="font-display font-extrabold text-[26px] tracking-tight text-slate-900">
                    Enter Owner Key
                  </h1>
                  <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                    Please provide your private owner key to unlock owner access.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="relative flex items-center">
                    <input
                      id="owner-key-input"
                      type={showOwnerKey ? 'text' : 'password'}
                      autoFocus
                      autoComplete="off"
                      value={ownerKeyInput}
                      onChange={(e) => {
                        setOwnerKeyInput(e.target.value);
                        setOwnerErrorMsg(null);
                      }}
                      placeholder={
                        !serverReachable
                          ? 'Key server unavailable'
                          : ownerConfigured
                            ? 'Enter Owner Key...'
                            : 'Set APP_OWNER_KEY in Secrets'
                      }
                      disabled={!ownerConfigured}
                      className="w-full h-[54px] pl-4 pr-28 rounded-2xl bg-[#F8FBFF] border border-blue-300 shadow-[0_0_0_3px_rgba(37,99,235,0.08)] focus:border-blue-600 focus:shadow-[0_0_0_4px_rgba(37,99,235,0.16)] font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-50 transition-all"
                    />
                    <div className="absolute right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowOwnerKey((prev) => !prev)}
                        aria-label={showOwnerKey ? 'Hide owner key' : 'Show owner key'}
                        disabled={!ownerConfigured}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 disabled:opacity-40 transition-colors"
                      >
                        {showOwnerKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePaste('owner')}
                        disabled={!ownerConfigured}
                        className="h-8 px-3 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-40 text-xs font-semibold text-blue-700 transition-colors"
                      >
                        Paste
                      </button>
                    </div>
                  </div>
                  {ownerErrorMsg && (
                    <p className="text-xs font-medium text-rose-600 px-1">{ownerErrorMsg}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={ownerSubmitting || !ownerConfigured}
                  className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-blue-700 to-blue-500 hover:from-blue-800 hover:to-blue-600 disabled:opacity-55 text-white font-display font-bold text-[15px] shadow-[0_10px_28px_rgba(37,99,235,0.3)] transition-all inline-flex items-center justify-center gap-2"
                >
                  {ownerSubmitting ? 'Verifying...' : 'Submit Key'}
                  {!ownerSubmitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleUnlockVisitor} className="space-y-6 pt-2 pb-1">
                <div className="text-center space-y-2">
                  <h1 className="font-display font-extrabold text-[26px] tracking-tight text-slate-900">
                    Enter Access Key
                  </h1>
                  <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                    Please provide your valid access key to unlock the application.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="relative flex items-center">
                    <input
                      id="access-key-input"
                      type={showKey ? 'text' : 'password'}
                      autoFocus
                      autoComplete="off"
                      value={keyInput}
                      onChange={(e) => {
                        setKeyInput(e.target.value);
                        setErrorMsg(null);
                      }}
                      placeholder={
                        visitorConfigured
                          ? 'Enter Key or Private Password...'
                          : 'Use Owner Key below'
                      }
                      disabled={!visitorConfigured}
                      className="w-full h-[54px] pl-4 pr-28 rounded-2xl bg-[#F8FBFF] border border-blue-300 shadow-[0_0_0_3px_rgba(37,99,235,0.08)] focus:border-blue-600 focus:shadow-[0_0_0_4px_rgba(37,99,235,0.16)] font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-50 transition-all"
                    />
                    <div className="absolute right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        aria-label={showKey ? 'Hide access key' : 'Show access key'}
                        disabled={!visitorConfigured}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 disabled:opacity-40 transition-colors"
                      >
                        {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePaste('visitor')}
                        disabled={!visitorConfigured}
                        className="h-8 px-3 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-40 text-xs font-semibold text-blue-700 transition-colors"
                      >
                        Paste
                      </button>
                    </div>
                  </div>
                  {errorMsg && (
                    <p className="text-xs font-medium text-rose-600 px-1">{errorMsg}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || !visitorConfigured}
                  className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-55 text-white font-display font-bold text-[15px] shadow-[0_10px_28px_rgba(37,99,235,0.3)] transition-all inline-flex items-center justify-center gap-2"
                >
                  {submitting ? 'Verifying...' : 'Submit Key'}
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Minimal Footer with subtle Bottom-Right Owner link */}
      <footer className="w-full px-6 py-4 flex items-center justify-between text-xs">
        <span className="text-slate-500">© {new Date().getFullYear()} Roblox</span>

        {(status === 'locked' || status === 'setup') && (
          <button
            type="button"
            onClick={() => {
              if (status === 'setup') {
                setOwnerMode((prev) => {
                  const next = !prev;
                  if (next) {
                    window.setTimeout(() => document.getElementById('owner-key-setup')?.focus(), 0);
                  }
                  return next;
                });
                setOwnerErrorMsg(null);
                return;
              }
              setOwnerMode((prev) => !prev);
              setErrorMsg(null);
              setOwnerErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors ${
              ownerMode
                ? 'text-blue-700 hover:text-blue-900'
                : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <Lock className="w-3.5 h-3.5 stroke-[1.75]" />
            {status === 'locked' && ownerMode ? 'Access Key' : 'Owner'}
          </button>
        )}
      </footer>
    </div>
  );
}
