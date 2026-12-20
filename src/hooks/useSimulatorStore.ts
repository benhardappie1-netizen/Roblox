import { useEffect, useState, useCallback } from 'react';
import {
  DEFAULT_PROFILE,
  INITIAL_FRIENDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
} from '../data/mockGames';
import type {
  Friend,
  NotificationItem,
  PublicRobloxPlayer,
  ToastMessage,
  Transaction,
  UserProfile,
} from '../types';
import { playTone } from '../utils/sound';

const STORAGE_KEY = 'my_roblox_simulator_state_v2';

interface PersistedState {
  profile: UserProfile;
  robuxBalance: number;
  transactions: Transaction[];
  friends: Friend[];
  notifications: NotificationItem[];
  likedGameIds: string[];
  favoriteGameIds: string[];
  recentGameIds: string[];
  highScores: Record<string, number>;
  lastDailyClaim: string | null;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const mergedProfile: UserProfile = {
        ...DEFAULT_PROFILE,
        ...(parsed.profile ?? {}),
      };
      if (!mergedProfile.linkedRobloxId && !mergedProfile.linkedManuallyCleared) {
        mergedProfile.linkedRobloxId = DEFAULT_PROFILE.linkedRobloxId;
      }
      return {
        profile: mergedProfile,
        robuxBalance: typeof parsed.robuxBalance === 'number' ? parsed.robuxBalance : 2500,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : INITIAL_TRANSACTIONS,
        friends: Array.isArray(parsed.friends) ? parsed.friends : INITIAL_FRIENDS,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
        likedGameIds: Array.isArray(parsed.likedGameIds) ? parsed.likedGameIds : ['1686885941'],
        favoriteGameIds: Array.isArray(parsed.favoriteGameIds) ? parsed.favoriteGameIds : ['994732206'],
        recentGameIds: Array.isArray(parsed.recentGameIds) ? parsed.recentGameIds : [],
        highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
        lastDailyClaim: typeof parsed.lastDailyClaim === 'string' ? parsed.lastDailyClaim : null,
      };
    }
  } catch {
    // Ignore storage read errors and fall back to defaults
  }

  return {
    profile: DEFAULT_PROFILE,
    robuxBalance: 2500,
    transactions: INITIAL_TRANSACTIONS,
    friends: INITIAL_FRIENDS,
    notifications: INITIAL_NOTIFICATIONS,
    likedGameIds: ['1686885941'],
    favoriteGameIds: ['994732206'],
    recentGameIds: [],
    highScores: {},
    lastDailyClaim: null,
  };
}

export function useSimulatorStore() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Sync light/dark class and whole-app color theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.appTheme = state.profile.profileTheme ?? 'default';
  }, [state.profile.theme, state.profile.profileTheme]);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      if (toast.type === 'success') {
        playTone(state.profile.soundEnabled, 'success');
      } else if (toast.type === 'error') {
        playTone(state.profile.soundEnabled, 'error');
      }
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    [state.profile.soundEnabled],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addNotification = useCallback(
    (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      setState((prev) => ({
        ...prev,
        notifications: [
          {
            ...notif,
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ].slice(0, 30),
      }));
    },
    [],
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [],
  );

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const toggleLikeGame = useCallback((gameId: string) => {
    setState((prev) => {
      const exists = prev.likedGameIds.includes(gameId);
      return {
        ...prev,
        likedGameIds: exists
          ? prev.likedGameIds.filter((id) => id !== gameId)
          : [...prev.likedGameIds, gameId],
      };
    });
  }, []);

  const toggleFavoriteGame = useCallback((gameId: string) => {
    setState((prev) => {
      const exists = prev.favoriteGameIds.includes(gameId);
      return {
        ...prev,
        favoriteGameIds: exists
          ? prev.favoriteGameIds.filter((id) => id !== gameId)
          : [...prev.favoriteGameIds, gameId],
      };
    });
  }, []);

  const trackRecentGame = useCallback((gameId: string) => {
    setState((prev) => ({
      ...prev,
      recentGameIds: [gameId, ...prev.recentGameIds.filter((id) => id !== gameId)].slice(0, 12),
    }));
  }, []);

  const recordGameOutcome = useCallback(
    (gameId: string, gameTitle: string, score: number, rewardRobux: number) => {
      setState((prev) => {
        const prevBest = prev.highScores[gameId] ?? 0;
        const nextHighScores =
          score > prevBest ? { ...prev.highScores, [gameId]: score } : prev.highScores;

        const nextBalance = prev.robuxBalance + Math.max(0, rewardRobux);
        const newTx: Transaction[] =
          rewardRobux > 0
            ? [
                {
                  id: `tx-${Date.now()}`,
                  type: 'game_reward',
                  senderName: gameTitle,
                  recipientName: prev.profile.username,
                  recipientDisplayName: prev.profile.displayName,
                  amount: rewardRobux,
                  note: `Earned in ${gameTitle} (Score: ${score.toLocaleString()})`,
                  timestamp: new Date().toISOString(),
                  simulatedOnly: true,
                },
                ...prev.transactions,
              ]
            : prev.transactions;

        const newNotifs: NotificationItem[] =
          rewardRobux > 0
            ? [
                {
                  id: `notif-${Date.now()}`,
                  title: `+${rewardRobux} R$ (Simulated) Earned`,
                  message: `You scored ${score.toLocaleString()} in ${gameTitle}.`,
                  timestamp: new Date().toISOString(),
                  read: false,
                  category: 'game' as const,
                },
                ...prev.notifications,
              ].slice(0, 30)
            : prev.notifications;

        return {
          ...prev,
          highScores: nextHighScores,
          robuxBalance: nextBalance,
          transactions: newTx,
          notifications: newNotifs,
        };
      });

      if (rewardRobux > 0) {
        pushToast({
          type: 'success',
          title: `+${rewardRobux} R$ (Simulated) earned`,
          description: `Added from ${gameTitle} to your local balance.`,
        });
      }
    },
    [pushToast],
  );

  const sendSimulatedTransfer = useCallback(
    (recipientUsername: string, amount: number, note: string): { ok: boolean; error?: string } => {
      const cleanRecipient = recipientUsername.trim();
      if (!cleanRecipient || cleanRecipient.length < 2) {
        return { ok: false, error: 'Enter a valid recipient username (at least 2 characters).' };
      }
      if (cleanRecipient.toLowerCase() === state.profile.username.toLowerCase()) {
        return { ok: false, error: 'You cannot transfer simulated Robux to yourself.' };
      }
      if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
        return { ok: false, error: 'Enter a whole simulated Robux amount greater than 0.' };
      }
      if (amount > state.robuxBalance) {
        return { ok: false, error: 'Insufficient simulated Robux balance.' };
      }

      const matchedFriend = state.friends.find(
        (f) => f.username.toLowerCase() === cleanRecipient.toLowerCase(),
      );

      const tx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'transfer_sent',
        senderName: state.profile.username,
        recipientName: matchedFriend ? matchedFriend.username : cleanRecipient,
        recipientDisplayName: matchedFriend?.displayName,
        recipientAvatarUrl: matchedFriend?.avatarHeadshotUrl ?? null,
        amount,
        note: note.trim() || 'Simulated Robux transfer',
        timestamp: new Date().toISOString(),
        simulatedOnly: true,
      };

      setState((prev) => ({
        ...prev,
        robuxBalance: prev.robuxBalance - amount,
        transactions: [tx, ...prev.transactions],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Sent ${amount.toLocaleString()} R$ (Simulated)`,
            message: `Transferred to @${tx.recipientName} inside the local simulator.`,
            timestamp: new Date().toISOString(),
            read: false,
            category: 'robux' as const,
          },
          ...prev.notifications,
        ].slice(0, 30),
      }));

      pushToast({
        type: 'success',
        title: `You sent ${amount.toLocaleString()} Robux`,
      });

      return { ok: true };
    },
    [state.profile.username, state.robuxBalance, state.friends, pushToast],
  );

  const giftRobloxPlayer = useCallback(
    (player: PublicRobloxPlayer, amount: number, note: string): { ok: boolean; error?: string } => {
      if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
        return { ok: false, error: 'Enter a whole simulated Robux amount greater than 0.' };
      }
      if (amount > state.robuxBalance) {
        return { ok: false, error: 'Insufficient simulated Robux balance.' };
      }

      const tx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'gift_sent',
        senderName: state.profile.username,
        recipientName: player.name,
        recipientDisplayName: player.displayName,
        recipientRobloxId: player.id,
        recipientAvatarUrl: player.avatarHeadshotUrl,
        amount,
        note: note.trim() || 'Simulated player gift (simulator-only)',
        timestamp: new Date().toISOString(),
        simulatedOnly: true,
      };

      setState((prev) => ({
        ...prev,
        robuxBalance: prev.robuxBalance - amount,
        transactions: [tx, ...prev.transactions],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Simulated Gift Logged for @${player.name}`,
            message: `${amount.toLocaleString()} R$ (Simulated) recorded in your private gift history. No real Roblox account was charged or credited.`,
            timestamp: new Date().toISOString(),
            read: false,
            category: 'gift' as const,
          },
          ...prev.notifications,
        ].slice(0, 30),
      }));

      pushToast({
        type: 'success',
        title: `Simulated Gift Sent to @${player.name}`,
        description: `${amount.toLocaleString()} R$ (Simulated) saved to gift history. Simulator-only.`,
      });

      return { ok: true };
    },
    [state.robuxBalance, state.profile.username, pushToast],
  );

  const claimDailyBonus = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (state.lastDailyClaim === today) {
      pushToast({
        type: 'info',
        title: 'Daily bonus already claimed',
        description: 'Come back tomorrow for another 250 R$ (Simulated).',
      });
      return false;
    }

    const bonusAmount = 250;
    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'daily_bonus',
      senderName: 'Simulator Treasury',
      recipientName: state.profile.username,
      recipientDisplayName: state.profile.displayName,
      amount: bonusAmount,
      note: 'Daily simulated Robux allowance',
      timestamp: new Date().toISOString(),
      simulatedOnly: true,
    };

    setState((prev) => ({
      ...prev,
      robuxBalance: prev.robuxBalance + bonusAmount,
      lastDailyClaim: today,
      transactions: [tx, ...prev.transactions],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: 'Daily Simulated Bonus Claimed',
          message: '+250 R$ (Simulated) added to your local simulator wallet.',
          timestamp: new Date().toISOString(),
          read: false,
          category: 'robux' as const,
        },
        ...prev.notifications,
      ].slice(0, 30),
    }));

    pushToast({
      type: 'success',
      title: '+250 R$ (Simulated) Claimed',
      description: 'Daily simulator allowance added to your balance.',
    });
    return true;
  }, [state.lastDailyClaim, state.profile.username, state.profile.displayName, pushToast]);

  const buySimulatedRobux = useCallback(
    (
      amount: number,
      packageLabel: string,
      priceLabel: string,
      plusPlan?: 'Plus' | 'Plus 500' | 'Plus 1000',
    ): { ok: boolean } => {
      const safeAmount = Math.max(0, Math.floor(amount));
      const tx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'robux_purchase',
        senderName: plusPlan ? `Roblox ${plusPlan} (Sim)` : 'Robux Store (Sim)',
        recipientName: state.profile.username,
        recipientDisplayName: state.profile.displayName,
        amount: safeAmount,
        note: `${packageLabel} · ${priceLabel} (Simulated)`,
        timestamp: new Date().toISOString(),
        simulatedOnly: true,
      };

      setState((prev) => ({
        ...prev,
        robuxBalance: prev.robuxBalance + safeAmount,
        profile: plusPlan ? { ...prev.profile, plusPlan } : prev.profile,
        transactions: [tx, ...prev.transactions],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title:
              safeAmount > 0
                ? `+${safeAmount.toLocaleString()} R$ (Simulated) Added`
                : `Activated ${plusPlan} (Simulated)`,
            message: `${packageLabel} completed in your local simulator. No real payment was made.`,
            timestamp: new Date().toISOString(),
            read: false,
            category: 'robux' as const,
          },
          ...prev.notifications,
        ].slice(0, 30),
      }));

      pushToast({
        type: 'success',
        title:
          safeAmount > 0
            ? `Purchased ${safeAmount.toLocaleString()} R$ (Simulated)`
            : `Activated ${plusPlan} (Simulated)`,
        description: 'Added to your local simulator wallet.',
      });

      return { ok: true };
    },
    [state.profile.username, state.profile.displayName, pushToast],
  );

  const addFriend = useCallback(
    (friend: Omit<Friend, 'id'>) => {
      const exists = state.friends.some(
        (f) => f.username.toLowerCase() === friend.username.toLowerCase(),
      );
      if (exists) {
        pushToast({
          type: 'info',
          title: `@${friend.username} is already on your friends list`,
        });
        return;
      }

      const newFriend: Friend = {
        ...friend,
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };

      setState((prev) => ({
        ...prev,
        friends: [newFriend, ...prev.friends],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: 'Friend Added',
            message: `@${friend.username} (${friend.displayName}) is now in your simulator friends list.`,
            timestamp: new Date().toISOString(),
            read: false,
            category: 'friend' as const,
          },
          ...prev.notifications,
        ].slice(0, 30),
      }));

      pushToast({
        type: 'success',
        title: `Added @${friend.username}`,
        description: 'Saved to your simulator friends list.',
      });
    },
    [state.friends, pushToast],
  );

  const addRobloxPlayerAsFriend = useCallback(
    (player: PublicRobloxPlayer) => {
      addFriend({
        username: player.name,
        displayName: player.displayName || player.name,
        status: 'Online',
        avatarStyle: 'classic',
        avatarBgColor: '#18181B',
        avatarHeadshotUrl: player.avatarHeadshotUrl,
        robloxId: player.id,
      });
    },
    [addFriend],
  );

  const removeFriend = useCallback(
    (friendId: string) => {
      const target = state.friends.find((f) => f.id === friendId);
      setState((prev) => ({
        ...prev,
        friends: prev.friends.filter((f) => f.id !== friendId),
      }));
      if (target) {
        pushToast({
          type: 'info',
          title: `Removed @${target.username} from friends`,
        });
      }
    },
    [state.friends, pushToast],
  );

  const resetAllSimulatorData = useCallback(() => {
    const fresh: PersistedState = {
      profile: { ...DEFAULT_PROFILE, theme: state.profile.theme },
      robuxBalance: 2500,
      transactions: INITIAL_TRANSACTIONS,
      friends: INITIAL_FRIENDS,
      notifications: INITIAL_NOTIFICATIONS,
      likedGameIds: ['1686885941'],
      favoriteGameIds: ['994732206'],
      recentGameIds: [],
      highScores: {},
      lastDailyClaim: null,
    };
    setState(fresh);
    pushToast({
      type: 'info',
      title: 'Simulator data reset',
      description: 'Restored default balance, friends, and transaction history.',
    });
  }, [state.profile.theme, pushToast]);

  const logout = useCallback(() => {
    updateProfile({ isLoggedIn: false });
    pushToast({
      type: 'info',
      title: 'Signed out of simulator',
    });
  }, [updateProfile, pushToast]);

  const loginAs = useCallback(
    (username: string, displayName?: string) => {
      const cleanUsername = username.trim() || DEFAULT_PROFILE.username;
      const cleanDisplay = displayName?.trim() || cleanUsername;
      updateProfile({
        username: cleanUsername,
        displayName: cleanDisplay,
        isLoggedIn: true,
      });
      pushToast({
        type: 'success',
        title: `Welcome back, ${cleanDisplay}`,
        description: `Signed in as @${cleanUsername}`,
      });
    },
    [updateProfile, pushToast],
  );

  const hydrateStarterFriends = useCallback(
    (
      usersMap: Record<
        string,
        { id: number; name: string; displayName: string; avatarHeadshotUrl: string | null }
      >,
    ) => {
      setState((prev) => {
        let changed = false;
        const nextFriends = prev.friends.map((f) => {
          const match = usersMap[f.username.toLowerCase()];
          if (!match) return f;
          if (
            f.robloxId === match.id &&
            f.avatarHeadshotUrl === match.avatarHeadshotUrl
          ) {
            return f;
          }
          changed = true;
          return {
            ...f,
            robloxId: f.robloxId ?? match.id,
            avatarHeadshotUrl: f.avatarHeadshotUrl || match.avatarHeadshotUrl,
          };
        });
        return changed ? { ...prev, friends: nextFriends } : prev;
      });
    },
    [],
  );

  return {
    ...state,
    toasts,
    pushToast,
    dismissToast,
    addNotification,
    markAllNotificationsRead,
    clearNotifications,
    updateProfile,
    toggleTheme,
    toggleLikeGame,
    toggleFavoriteGame,
    trackRecentGame,
    recordGameOutcome,
    sendSimulatedTransfer,
    giftRobloxPlayer,
    claimDailyBonus,
    buySimulatedRobux,
    addFriend,
    addRobloxPlayerAsFriend,
    removeFriend,
    hydrateStarterFriends,
    resetAllSimulatorData,
    logout,
    loginAs,
    canClaimDaily: state.lastDailyClaim !== new Date().toISOString().slice(0, 10),
  };
}
