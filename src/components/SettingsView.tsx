import { useEffect, useState } from 'react';
import {
  Sun,
  Moon,
  Volume2,
  LayoutGrid,
  RotateCcw,
  LogOut,
  Check,
  Crown,
  KeyRound,
  UserX,
  Clock,
  Copy,
  Trash2,
  Ban,
  Plus,
  Lock,
} from 'lucide-react';
import type { UserProfile } from '../types';
import { apiFetch, getAccessRole, lockAccessSession } from '../lib/accessAuth';

type KeyDurationTier = '1h' | '10h' | '24h' | '3d' | '7d' | 'lifetime';

interface TimedKeyItem {
  id: string;
  maskedKey: string;
  durationTier: KeyDurationTier;
  durationLabel: string;
  shortLabel: string;
  note: string;
  createdAt: number;
  activatedAt: number | null;
  expiresAt: number | null;
  useCount: number;
  revoked: boolean;
  status: 'revoked' | 'expired' | 'active' | 'unused';
}

const KEY_DURATION_OPTIONS: Array<{ value: KeyDurationTier; label: string }> = [
  { value: '1h', label: '1 Hour' },
  { value: '10h', label: '10 Hours' },
  { value: '24h', label: '24 Hours' },
  { value: '3d', label: '3 Days' },
  { value: '7d', label: '7 Days' },
  { value: 'lifetime', label: 'Lifetime' },
];

function formatRemaining(expiresAt: number): string {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'Expired';
  const totalMins = Math.floor(diff / 60_000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

interface SettingsViewProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onToggleTheme: () => void;
  onResetAll: () => void;
  onLogout: () => void;
  onNotifySaved: (msg: string) => void;
}

export function SettingsView({
  profile,
  onUpdateProfile,
  onToggleTheme,
  onResetAll,
  onLogout,
  onNotifySaved,
}: SettingsViewProps) {
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const isOwner = getAccessRole() === 'owner';
  const [ownerInfo, setOwnerInfo] = useState<{
    accessSource: 'env' | 'setup' | 'none';
    visitorSessions: number;
    ownerSessions: number;
  } | null>(null);
  const [newVisitorKey, setNewVisitorKey] = useState('');
  const [revokeOnChange, setRevokeOnChange] = useState(true);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [ownerMsg, setOwnerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Timed license key generator state
  const [timedKeys, setTimedKeys] = useState<TimedKeyItem[]>([]);
  const [selectedDuration, setSelectedDuration] = useState<KeyDurationTier>('24h');
  const [keyNote, setKeyNote] = useState('');
  const [justGenerated, setJustGenerated] = useState<{ key: string; label: string } | null>(null);
  const [copiedGenerated, setCopiedGenerated] = useState(false);

  const loadTimedKeys = () => {
    apiFetch('/api/access/owner/keys')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { keys?: TimedKeyItem[] } | null) => {
        if (data?.keys) setTimedKeys(data.keys);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!isOwner) return;
    let cancelled = false;
    apiFetch('/api/access/owner/info')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            accessSource: 'env' | 'setup' | 'none';
            visitorSessions: number;
            ownerSessions: number;
          } | null,
        ) => {
          if (!cancelled && data) setOwnerInfo(data);
        },
      )
      .catch(() => {});
    apiFetch('/api/access/owner/keys')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { keys?: TimedKeyItem[] } | null) => {
        if (!cancelled && data?.keys) setTimedKeys(data.keys);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOwner]);

  const handleGenerateTimedKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerBusy(true);
    setOwnerMsg(null);
    setCopiedGenerated(false);
    try {
      const res = await apiFetch('/api/access/owner/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration: selectedDuration, note: keyNote }),
      });
      const data = (await res.json()) as {
        key?: string;
        record?: TimedKeyItem;
        error?: string;
      };
      if (!res.ok || !data.key || !data.record) {
        setOwnerMsg({ type: 'err', text: data.error ?? 'Could not generate key.' });
        return;
      }
      setJustGenerated({ key: data.key, label: data.record.durationLabel });
      setKeyNote('');
      setTimedKeys((prev) => [data.record!, ...prev]);
      onNotifySaved(`Generated ${data.record.durationLabel} key.`);
    } catch {
      setOwnerMsg({ type: 'err', text: 'Network error while generating key.' });
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleCopyGenerated = async () => {
    if (!justGenerated) return;
    try {
      await navigator.clipboard.writeText(justGenerated.key);
      setCopiedGenerated(true);
      window.setTimeout(() => setCopiedGenerated(false), 2000);
    } catch {
      setOwnerMsg({ type: 'err', text: 'Copy failed. Select and copy the key manually.' });
    }
  };

  const handleRevokeTimedKey = async (id: string) => {
    setOwnerBusy(true);
    setOwnerMsg(null);
    try {
      const res = await apiFetch(`/api/access/owner/keys/${encodeURIComponent(id)}/revoke`, {
        method: 'POST',
      });
      const data = (await res.json()) as { record?: TimedKeyItem; error?: string };
      if (!res.ok) {
        setOwnerMsg({ type: 'err', text: data.error ?? 'Could not revoke key.' });
        return;
      }
      if (data.record) {
        setTimedKeys((prev) => prev.map((k) => (k.id === id ? data.record! : k)));
      } else {
        loadTimedKeys();
      }
      setOwnerMsg({ type: 'ok', text: 'Key revoked and active sessions signed out.' });
    } catch {
      setOwnerMsg({ type: 'err', text: 'Network error while revoking key.' });
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleDeleteTimedKey = async (id: string) => {
    setOwnerBusy(true);
    setOwnerMsg(null);
    try {
      const res = await apiFetch(`/api/access/owner/keys/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setOwnerMsg({ type: 'err', text: 'Could not delete key.' });
        return;
      }
      setTimedKeys((prev) => prev.filter((k) => k.id !== id));
    } catch {
      setOwnerMsg({ type: 'err', text: 'Network error while deleting key.' });
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleUpdateVisitorKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newVisitorKey.trim();
    if (clean.length < 4) {
      setOwnerMsg({ type: 'err', text: 'New access key must be at least 4 characters.' });
      return;
    }
    setOwnerBusy(true);
    setOwnerMsg(null);
    try {
      const res = await apiFetch('/api/access/owner/update-access-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: clean, revokeVisitors: revokeOnChange }),
      });
      const data = (await res.json()) as { ok?: boolean; revokedCount?: number; error?: string };
      if (!res.ok) {
        setOwnerMsg({ type: 'err', text: data.error ?? 'Could not update visitor key.' });
        return;
      }
      setNewVisitorKey('');
      setOwnerMsg({
        type: 'ok',
        text: revokeOnChange
          ? `Visitor key updated (${data.revokedCount ?? 0} visitor sessions signed out).`
          : 'Visitor key updated.',
      });
      if (revokeOnChange) {
        setOwnerInfo((prev) => (prev ? { ...prev, visitorSessions: 0 } : prev));
      }
      onNotifySaved('Visitor access key updated.');
    } catch {
      setOwnerMsg({ type: 'err', text: 'Network error while updating key.' });
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleRevokeVisitors = async () => {
    setOwnerBusy(true);
    setOwnerMsg(null);
    try {
      const res = await apiFetch('/api/access/owner/revoke-visitors', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; revokedCount?: number; error?: string };
      if (!res.ok) {
        setOwnerMsg({ type: 'err', text: data.error ?? 'Could not lock visitor sessions.' });
        return;
      }
      setOwnerInfo((prev) => (prev ? { ...prev, visitorSessions: 0 } : prev));
      setOwnerMsg({
        type: 'ok',
        text: `Signed out ${data.revokedCount ?? 0} active visitor sessions.`,
      });
    } catch {
      setOwnerMsg({ type: 'err', text: 'Network error while revoking sessions.' });
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().replace(/\s+/g, '_');
    if (cleanUser.length < 2) return;
    onUpdateProfile({
      username: cleanUser,
      displayName: displayName.trim() || cleanUser,
    });
    onNotifySaved('Account settings saved locally.');
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-900 dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
          Configure appearance, simulator account details, and local storage preferences.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
        <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white">
          Appearance & Preferences
        </h2>

        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">
              Theme Mode
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Switch between clean Roblox light mode and dark mode.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="h-10 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white inline-flex items-center gap-2 transition-colors"
          >
            {profile.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4" />
                Light Mode
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                Dark Mode
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-neutral-500" />
            <div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                Simulator Sound Effects
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Subtle Web Audio feedback for rewards and notifications.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateProfile({ soundEnabled: !profile.soundEnabled })}
            className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors ${
              profile.soundEnabled
                ? 'bg-[#00B06F] text-white'
                : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            {profile.soundEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <LayoutGrid className="w-4 h-4 text-neutral-500" />
            <div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                Compact Game Grid
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Fit tighter cards on desktop catalog screens.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateProfile({ compactGrid: !profile.compactGrid })}
            className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-colors ${
              profile.compactGrid
                ? 'bg-[#191919] text-white dark:bg-white dark:text-[#111216]'
                : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            {profile.compactGrid ? 'Compact' : 'Standard'}
          </button>
        </div>
      </section>

      {/* Account Settings */}
      <section className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-6">
        <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white mb-4">
          Simulator Account Settings
        </h2>

        <form onSubmit={handleSaveAccount} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-username"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Simulator Username
              </label>
              <input
                id="settings-username"
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="settings-display"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Display Name
              </label>
              <input
                id="settings-display"
                type="text"
                maxLength={32}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-[#191919] dark:bg-white text-white dark:text-[#111216] hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Save Account Changes
          </button>
        </form>
      </section>

      {/* Owner Access Key Controls (visible only when unlocked with the Owner Key) */}
      {isOwner && (
        <section className="rounded-2xl bg-white dark:bg-[#191B20] border border-amber-500/35 p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white inline-flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                Owner Key Controls
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Manage the separate visitor access key and active visitor sessions.
              </p>
            </div>
            {ownerInfo && (
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                {ownerInfo.visitorSessions} visitor{ownerInfo.visitorSessions === 1 ? '' : 's'} active
              </span>
            )}
          </div>

          {ownerInfo?.accessSource === 'env' ? (
            <p className="text-xs text-neutral-600 dark:text-neutral-400 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5">
              The visitor key is currently managed by <span className="font-semibold">APP_ACCESS_KEY</span> in your server Secrets. Update it there to rotate the visitor key.
            </p>
          ) : (
            <form onSubmit={handleUpdateVisitorKey} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    autoComplete="off"
                    value={newVisitorKey}
                    onChange={(e) => {
                      setNewVisitorKey(e.target.value);
                      setOwnerMsg(null);
                    }}
                    placeholder="New visitor access key (min 4 chars)"
                    className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={ownerBusy}
                  className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Update Visitor Key
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={revokeOnChange}
                  onChange={(e) => setRevokeOnChange(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                Sign out current visitors when changing the key
              </label>
            </form>
          )}

          {/* Timed License Key Generator (1h / 10h / 24h / 3d / 7d) */}
          <div className="space-y-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div className="space-y-0.5">
              <h3 className="font-display font-bold text-sm text-neutral-900 dark:text-white inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-cyan-500" />
                Timed Keys
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Create keys that expire automatically after first use.
              </p>
            </div>

            <form onSubmit={handleGenerateTimedKey} className="space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {KEY_DURATION_OPTIONS.map((opt) => {
                  const active = selectedDuration === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedDuration(opt.value)}
                      className={`h-9 rounded-xl text-xs font-bold transition-colors border ${
                        active
                          ? opt.value === 'lifetime'
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-transparent shadow-xs'
                            : 'bg-gradient-to-r from-[#18C8E8] to-[#7C3AED] text-white border-transparent shadow-xs'
                          : 'bg-neutral-50 dark:bg-[#111216] border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-cyan-500/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  maxLength={40}
                  value={keyNote}
                  onChange={(e) => setKeyNote(e.target.value)}
                  placeholder="Optional label (e.g. For Alex)"
                  className="flex-1 h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400"
                />
                <button
                  type="submit"
                  disabled={ownerBusy}
                  className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#18C8E8] via-[#4F6AF5] to-[#A12EF8] hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Generate Key
                </button>
              </div>
            </form>

            {justGenerated && (
              <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/35 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                    New {justGenerated.label} Key — Copy now
                  </span>
                  <button
                    type="button"
                    onClick={() => setJustGenerated(null)}
                    className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#0D0F14] border border-cyan-500/30 font-mono text-xs sm:text-sm font-bold text-neutral-900 dark:text-cyan-200 select-all break-all">
                    {justGenerated.key}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyGenerated()}
                    className="h-9 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {copiedGenerated ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedGenerated ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  {justGenerated.label === 'Lifetime'
                    ? 'Shown only once for security. This pass never expires unless you revoke or delete it.'
                    : 'Shown only once for security. Its timer starts the first time someone uses it.'}
                </p>
              </div>
            )}

            {timedKeys.length > 0 && (
              <div className="space-y-2">
                {timedKeys.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-800"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="font-mono text-xs font-semibold text-neutral-900 dark:text-white">
                          {item.maskedKey}
                        </code>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            item.durationTier === 'lifetime'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                          }`}
                        >
                          {item.shortLabel}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            item.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : item.status === 'unused'
                                ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                                : 'bg-red-500/15 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {item.status === 'active'
                            ? item.durationTier === 'lifetime'
                              ? 'Never expires'
                              : item.expiresAt
                                ? formatRemaining(item.expiresAt)
                                : 'Active'
                            : item.status === 'unused'
                              ? 'Unused'
                              : item.status === 'revoked'
                                ? 'Revoked'
                                : 'Expired'}
                        </span>
                      </div>
                      {item.note && (
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {item.note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!item.revoked && item.status !== 'expired' && (
                        <button
                          type="button"
                          disabled={ownerBusy}
                          onClick={() => void handleRevokeTimedKey(item.id)}
                          title="Revoke key"
                          className="h-7 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <Ban className="w-3 h-3" />
                          Revoke
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={ownerBusy}
                        onClick={() => void handleDeleteTimedKey(item.id)}
                        aria-label="Delete key"
                        className="h-7 w-7 rounded-lg bg-neutral-200/70 dark:bg-neutral-800 hover:bg-red-500/15 text-neutral-600 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 inline-flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Generated keys are stored securely in server memory and reset when the server restarts.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={ownerBusy}
                onClick={handleRevokeVisitors}
                className="h-9 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-60 text-xs font-semibold text-neutral-900 dark:text-white inline-flex items-center gap-2 transition-colors"
              >
                <UserX className="w-4 h-4" />
                Lock Out Active Visitors
              </button>
              <button
                type="button"
                onClick={() => void lockAccessSession()}
                className="h-9 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-900 dark:text-white inline-flex items-center gap-2 transition-colors"
              >
                <Lock className="w-4 h-4" />
                Lock Site
              </button>
            </div>

            {ownerMsg && (
              <p
                className={`text-xs font-medium ${
                  ownerMsg.type === 'ok'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {ownerMsg.text}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Session & Data */}
      <section className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
        <h2 className="font-display font-bold text-base text-neutral-900 dark:text-white">
          Session & Local Data
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          All settings, simulated Robux balances, gift logs, and high scores are stored strictly in your browser&apos;s local storage.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onLogout}
            className="h-10 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Log Out of Simulator
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="h-10 px-4 rounded-xl border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Simulator Data
          </button>
        </div>
      </section>

      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl space-y-4">
            <h3 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
              Reset Local Simulator?
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              This will restore your default 2,500 R$ (Simulated) balance, starter friends, and sample transaction history.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="flex-1 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmResetOpen(false);
                }}
                className="flex-1 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
