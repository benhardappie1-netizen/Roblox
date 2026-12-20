import { useState } from 'react';
import { LogIn, Sun, Moon } from 'lucide-react';
import type { UserProfile } from '../types';
import { AvatarView } from './AvatarView';

interface SignedOutScreenProps {
  profile: UserProfile;
  onLogin: (username: string, displayName?: string) => void;
  onToggleTheme: () => void;
}

export function SignedOutScreen({
  profile,
  onLogin,
  onToggleTheme,
}: SignedOutScreenProps) {
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(username, displayName);
  };

  return (
    <div className="min-h-screen bg-[#F2F4F5] dark:bg-[#111216] flex flex-col items-center justify-center p-4">
      <button
        type="button"
        onClick={onToggleTheme}
        className="fixed top-4 right-4 w-10 h-10 rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 inline-flex items-center justify-center text-neutral-700 dark:text-neutral-200"
        aria-label="Toggle color theme"
      >
        {profile.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-7 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center">
          <AvatarView
            style={profile.avatarStyle}
            bgColor={profile.avatarBgColor}
            alt={profile.displayName}
            size="lg"
          />
          <h1 className="font-display font-bold text-2xl text-neutral-900 dark:text-white mt-4">
            My Roblox Simulator
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Private local gaming simulator · No real Roblox login required
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Simulator Username
            </label>
            <input
              id="login-username"
              type="text"
              required
              minLength={2}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="login-display"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="login-display"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#00B06F] hover:bg-[#009960] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Enter Simulator
          </button>
        </form>
      </div>
    </div>
  );
}
