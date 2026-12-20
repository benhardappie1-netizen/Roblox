import { useState } from 'react';
import {
  UserPlus,
  Search,
  Send,
  Play,
  Trash2,
  Globe,
} from 'lucide-react';
import type { AvatarStyle, Friend } from '../types';
import { AvatarView } from './AvatarView';

interface FriendsViewProps {
  friends: Friend[];
  onAddFriend: (friend: Omit<Friend, 'id'>) => void;
  onRemoveFriend: (id: string) => void;
  onSendRobuxToFriend: (username: string) => void;
  onJoinGame: (gameId: string) => void;
  onOpenLiveSearch: () => void;
  onViewProfile?: (robloxId: number) => void;
}

type StatusFilter = 'All' | 'Online' | 'In-Game';

const AVATAR_STYLES: AvatarStyle[] = [
  'classic',
  'visor',
  'knight',
  'builder',
  'neon',
  'astronaut',
];

const BG_COLORS = ['#18181B', '#2563EB', '#059669', '#DC2626', '#4F46E5', '#D97706'];

export function FriendsView({
  friends,
  onAddFriend,
  onRemoveFriend,
  onSendRobuxToFriend,
  onJoinGame,
  onOpenLiveSearch,
  onViewProfile,
}: FriendsViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');

  const filtered = friends.filter((f) => {
    if (filter === 'Online' && f.status === 'Offline') return false;
    if (filter === 'In-Game' && f.status !== 'In-Game') return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.username.toLowerCase().includes(q) ||
      f.displayName.toLowerCase().includes(q)
    );
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = newUsername.trim();
    if (cleanUser.length < 2) return;

    const style = AVATAR_STYLES[Math.floor(Math.random() * AVATAR_STYLES.length)];
    const color = BG_COLORS[Math.floor(Math.random() * BG_COLORS.length)];

    onAddFriend({
      username: cleanUser,
      displayName: newDisplayName.trim() || cleanUser,
      status: 'Online',
      avatarStyle: style,
      avatarBgColor: color,
    });
    setNewUsername('');
    setNewDisplayName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-900 dark:text-white">
            Friends ({friends.length})
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Join active mini-games, send simulated Robux, or add players from Live Search.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenLiveSearch}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5" />
            Find Real Players
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="h-9 px-3.5 rounded-xl bg-[#191919] dark:bg-white text-white dark:text-[#111216] hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Custom Friend
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label
              htmlFor="friend-username"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
            >
              Username
            </label>
            <input
              id="friend-username"
              type="text"
              required
              minLength={2}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. TurboBuilder"
              className="w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
            />
          </div>
          <div>
            <label
              htmlFor="friend-display"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
            >
              Display Name
            </label>
            <input
              id="friend-display"
              type="text"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="e.g. Jordan"
              className="w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#111216] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 h-10 rounded-xl bg-[#00B06F] hover:bg-[#009960] text-white text-xs font-semibold"
            >
              Save Friend
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 w-fit">
          {(['All', 'Online', 'In-Game'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === tab
                  ? 'bg-[#191919] text-white dark:bg-white dark:text-[#111216]'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter friends..."
            aria-label="Filter friends"
            className="w-full h-9 pl-9 pr-3 text-sm rounded-xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-white"
          />
        </div>
      </div>

      {/* Friends Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 py-12 px-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
          No friends match this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((friend) => (
            <div
              key={friend.id}
              className="rounded-2xl bg-white dark:bg-[#191B20] border border-neutral-200 dark:border-neutral-800 p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <AvatarView
                  style={friend.avatarStyle}
                  bgColor={friend.avatarBgColor}
                  imageUrl={friend.avatarHeadshotUrl}
                  alt={friend.displayName}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="font-display font-semibold text-sm text-neutral-900 dark:text-white truncate">
                    {friend.displayName}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    @{friend.username}
                    {friend.robloxId ? ` · ID: ${friend.robloxId}` : ''}
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 truncate">
                    {friend.status === 'In-Game' && friend.currentGameTitle
                      ? `Playing ${friend.currentGameTitle}`
                      : friend.status}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {friend.robloxId && onViewProfile && (
                  <button
                    type="button"
                    onClick={() => onViewProfile(friend.robloxId!)}
                    className="h-8 px-2.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-semibold"
                    title="Open real Roblox profile"
                  >
                    Profile
                  </button>
                )}
                {friend.currentGameId && (
                  <button
                    type="button"
                    onClick={() => onJoinGame(friend.currentGameId!)}
                    className="h-8 px-2.5 rounded-lg bg-[#00B06F] hover:bg-[#009960] text-white text-xs font-semibold inline-flex items-center gap-1"
                    title={`Play ${friend.currentGameTitle}`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Play
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSendRobuxToFriend(friend.username)}
                  className="h-8 px-2.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 text-xs font-semibold inline-flex items-center gap-1"
                  title="Send Simulated Robux"
                >
                  <Send className="w-3 h-3" />
                  Send R$
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFriend(friend.id)}
                  className="w-8 h-8 rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center"
                  aria-label={`Remove ${friend.displayName}`}
                  title="Remove Friend"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
