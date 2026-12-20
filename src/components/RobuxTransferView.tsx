import { useEffect, useState } from 'react';
import {
  Send,
  Gift,
  AlertCircle,
  Check,
  CheckCircle2,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Info,
  Tag,
  Gamepad2,
  Paintbrush,
  PiggyBank,
  Sparkles,
  X,
  History,
  Star,
  Calendar,
  Users,
  Clock,
  BadgeCheck,
  Loader2,
} from 'lucide-react';
import type { Friend, LiveRobloxGame, PublicRobloxPlayer, Transaction } from '../types';
import { RobuxIcon } from './RobuxIcon';
import { AvatarView } from './AvatarView';
import { apiFetch } from '../lib/accessAuth';

interface RobuxPackage {
  id: string;
  amount: number;
  baseAmount: number;
  bonusMore: number;
  priceLabel: string;
  forYou?: boolean;
  includesBonusItem?: boolean;
}

interface PlusPlanOption {
  id: 'Plus' | 'Plus 500' | 'Plus 1000';
  title: string;
  priceLabel: string;
  originalPrice?: string;
  buttonLabel: string;
  monthlyRobux: number;
  perks: Array<{ icon: 'tag' | 'game' | 'robux' | 'paint' | 'plus' | 'piggy'; text: string }>;
}

const BONUS_PICKED_PACKAGES: RobuxPackage[] = [
  { id: 'pkg-24000', amount: 24000, baseAmount: 22500, bonusMore: 1500, priceLabel: '₱13.6K', includesBonusItem: true },
  { id: 'pkg-11000', amount: 11000, baseAmount: 10000, bonusMore: 1000, priceLabel: '₱6,800.00', includesBonusItem: true },
  { id: 'pkg-5250', amount: 5250, baseAmount: 4500, bonusMore: 750, priceLabel: '₱3,400.00', includesBonusItem: true },
  { id: 'pkg-3625', amount: 3625, baseAmount: 3150, bonusMore: 475, priceLabel: '₱1,990.00', includesBonusItem: true },
  { id: 'pkg-2000', amount: 2000, baseAmount: 1700, bonusMore: 300, priceLabel: '₱1,360.00', includesBonusItem: true },
];

const STANDARD_ROBUX_PACKAGES: RobuxPackage[] = [
  { id: 'pkg-2550', amount: 2550, baseAmount: 2200, bonusMore: 350, priceLabel: '₱1,700.00' },
  { id: 'pkg-1500', amount: 1500, baseAmount: 1200, bonusMore: 300, priceLabel: '₱1,020.00' },
  { id: 'pkg-1000', amount: 1000, baseAmount: 800, bonusMore: 200, priceLabel: '₱680.00' },
  { id: 'pkg-700', amount: 700, baseAmount: 560, bonusMore: 140, priceLabel: '₱490.00' },
  { id: 'pkg-500', amount: 500, baseAmount: 400, bonusMore: 100, priceLabel: '₱350.00', forYou: true },
];

const PLUS_PLANS: PlusPlanOption[] = [
  {
    id: 'Plus',
    title: 'Roblox Plus',
    priceLabel: '₱350.00',
    buttonLabel: '₱350.00/month',
    monthlyRobux: 0,
    perks: [
      { icon: 'tag', text: 'Up to 20% off on items and avatars' },
      { icon: 'game', text: 'Free private servers' },
      { icon: 'robux', text: 'Send Robux for free' },
      { icon: 'paint', text: 'Customize profile and app theme' },
    ],
  },
  {
    id: 'Plus 500',
    title: 'Plus 500',
    originalPrice: '₱700.00',
    priceLabel: '₱620.00',
    buttonLabel: '₱620.00/month',
    monthlyRobux: 500,
    perks: [
      { icon: 'plus', text: 'Everything in Plus' },
      { icon: 'robux', text: '+500 Robux every month' },
      { icon: 'piggy', text: '₱700.00 total value' },
    ],
  },
  {
    id: 'Plus 1000',
    title: 'Plus 1000',
    originalPrice: '₱1,030.00',
    priceLabel: '₱890.00',
    buttonLabel: '₱890.00/month',
    monthlyRobux: 1000,
    perks: [
      { icon: 'plus', text: 'Everything in Plus' },
      { icon: 'robux', text: '+1,000 Robux every month' },
      { icon: 'piggy', text: '₱1,030.00 total value' },
    ],
  },
];

const FAQ_ITEMS = [
  {
    id: 'what',
    question: 'What are Robux?',
    answer:
      'In this simulator, Robux (R$) is your virtual currency used to test avatar upgrades, send transfers to friends, and gift experiences. All balances and purchases here are simulated locally in your browser with no real charges.',
  },
  {
    id: 'where',
    question: 'Where are my Robux?',
    answer:
      'Your simulated Robux balance is shown in the top-right pill next to the Send button and in your local Transaction History. Every purchase, daily bonus, and mini-game reward updates your balance immediately.',
  },
  {
    id: 'expire',
    question: 'Do Robux expire?',
    answer:
      'No — your simulated Robux stays saved in your browser storage across sessions unless you clear browser data or reset simulator settings.',
  },
  {
    id: 'redeem',
    question: 'How to redeem your gift card?',
    answer:
      'Enter any simulated gift card code below (for example: SIM500 or ROBLOX1000) to credit bonus simulated Robux directly to your wallet.',
  },
];

interface RobuxTransferViewProps {
  username: string;
  displayName?: string;
  robuxBalance: number;
  friends: Friend[];
  transactions: Transaction[];
  canClaimDaily: boolean;
  preselectedRecipient?: string | null;
  plusPlan?: 'Plus' | 'Plus 500' | 'Plus 1000' | null;
  featuredBonusGame?: LiveRobloxGame | null;
  onClaimDaily: () => void;
  onBuyRobux: (
    amount: number,
    packageLabel: string,
    priceLabel: string,
    plusPlan?: 'Plus' | 'Plus 500' | 'Plus 1000',
  ) => { ok: boolean };
  onSendTransfer: (
    recipientUsername: string,
    amount: number,
    note: string,
  ) => { ok: boolean; error?: string };
  onOpenPlayerSearch: () => void;
}

type HistoryFilter = 'all' | 'purchases' | 'transfers' | 'gifts' | 'rewards';

function PlusHexIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L20.2 7.25V16.75L12 21.5L3.8 16.75V7.25L12 2.5Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 7.2L16.2 9.6V14.4L12 16.8L7.8 14.4V9.6L12 7.2Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <rect x="10.8" y="10.8" width="2.4" height="2.4" fill="currentColor" />
    </svg>
  );
}

export function RobuxTransferView({
  username,
  displayName,
  robuxBalance,
  friends,
  transactions,
  canClaimDaily,
  preselectedRecipient,
  plusPlan,
  featuredBonusGame,
  onClaimDaily,
  onBuyRobux,
  onSendTransfer,
  onOpenPlayerSearch,
}: RobuxTransferViewProps) {
  // Modals
  const [sendModalOpen, setSendModalOpen] = useState(Boolean(preselectedRecipient));
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [pendingPurchase, setPendingPurchase] = useState<{
    amount: number;
    label: string;
    priceLabel: string;
    bonusNote?: string;
    plusPlan?: 'Plus' | 'Plus 500' | 'Plus 1000';
  } | null>(null);
  const [justPurchasedAmount, setJustPurchasedAmount] = useState<number | null>(null);

  // Send form state
  const [recipient, setRecipient] = useState(preselectedRecipient ?? '');
  const [friendSearch, setFriendSearch] = useState('');
  const [amountInput, setAmountInput] = useState('100');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sendModalStep, setSendModalStep] = useState<'pick' | 'amount' | 'confirm' | 'sent'>(
    preselectedRecipient ? 'amount' : 'pick',
  );
  const [lastSentAmount, setLastSentAmount] = useState<number>(0);
  const [selectedLivePlayer, setSelectedLivePlayer] = useState<PublicRobloxPlayer | null>(null);
  const [liveSearchResults, setLiveSearchResults] = useState<PublicRobloxPlayer[]>([]);
  const [loadingLiveSearch, setLoadingLiveSearch] = useState(false);
  const [liveSearchRateLimited, setLiveSearchRateLimited] = useState(false);
  const [joinYearsByKey, setJoinYearsByKey] = useState<Record<string, string | null>>({});
  const [loadingJoinYear, setLoadingJoinYear] = useState(false);

  // FAQ + Gift card state
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({});
  const [giftCode, setGiftCode] = useState('');
  const [giftCodeMsg, setGiftCodeMsg] = useState<string | null>(null);
  const [plusLearnMoreOpen, setPlusLearnMoreOpen] = useState(false);
  const [bonusInfoOpen, setBonusInfoOpen] = useState(false);

  // History filter
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [historySearch, setHistorySearch] = useState('');

  useEffect(() => {
    if (preselectedRecipient) {
      setRecipient(preselectedRecipient);
      setSelectedLivePlayer(null);
      setSendModalOpen(true);
      setSendModalStep('amount');
      setErrorMsg(null);
    }
  }, [preselectedRecipient]);

  const parsedAmount = Number(amountInput);

  const selectedFriendObj = friends.find(
    (f) => f.username.toLowerCase() === recipient.trim().toLowerCase(),
  );

  const activeRecipientRobloxId = selectedFriendObj?.robloxId ?? selectedLivePlayer?.id;
  const activeRecipientDisplayName =
    selectedFriendObj?.displayName || selectedLivePlayer?.displayName || recipient.trim();
  const activeRecipientUsername =
    selectedFriendObj?.username || selectedLivePlayer?.name || recipient.trim();
  const activeRecipientAvatarUrl =
    selectedFriendObj?.avatarHeadshotUrl ?? selectedLivePlayer?.avatarHeadshotUrl ?? null;

  const recipientLookupKey = activeRecipientRobloxId
    ? `id:${activeRecipientRobloxId}`
    : recipient.trim()
      ? `name:${recipient.trim().toLowerCase()}`
      : '';
  const recipientJoinYear = recipientLookupKey ? joinYearsByKey[recipientLookupKey] : undefined;

  useEffect(() => {
    if (!sendModalOpen || !recipientLookupKey) return;
    if (Object.prototype.hasOwnProperty.call(joinYearsByKey, recipientLookupKey)) return;

    let cancelled = false;
    setLoadingJoinYear(true);

    const url = activeRecipientRobloxId
      ? `/api/roblox/user/${activeRecipientRobloxId}`
      : `/api/roblox/by-username/${encodeURIComponent(recipient.trim())}`;

    apiFetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { player?: { created?: string } } | null) => {
        if (cancelled) return;
        const created = data?.player?.created;
        const year =
          created && !Number.isNaN(Date.parse(created))
            ? String(new Date(created).getUTCFullYear())
            : null;
        setJoinYearsByKey((prev) => ({ ...prev, [recipientLookupKey]: year }));
      })
      .catch(() => {
        if (!cancelled) {
          setJoinYearsByKey((prev) => ({ ...prev, [recipientLookupKey]: null }));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingJoinYear(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sendModalOpen, recipientLookupKey, activeRecipientRobloxId, recipient, joinYearsByKey]);

  // Debounced live Roblox player search inside the Send Robux modal picker
  useEffect(() => {
    const q = friendSearch.trim();
    if (!sendModalOpen || sendModalStep !== 'pick' || q.length < 2) {
      setLiveSearchResults([]);
      setLoadingLiveSearch(false);
      setLiveSearchRateLimited(false);
      return;
    }

    let cancelled = false;
    setLoadingLiveSearch(true);
    setLiveSearchRateLimited(false);

    const timer = window.setTimeout(() => {
      apiFetch(`/api/roblox/search?q=${encodeURIComponent(q)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { players?: PublicRobloxPlayer[]; rateLimited?: boolean } | null) => {
          if (cancelled) return;
          setLiveSearchRateLimited(Boolean(data?.rateLimited));
          setLiveSearchResults(Array.isArray(data?.players) ? data.players : []);
        })
        .catch(() => {
          if (!cancelled) {
            setLiveSearchResults([]);
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingLiveSearch(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [friendSearch, sendModalOpen, sendModalStep]);

  const isSearchingPlayers = friendSearch.trim().length > 0;

  const openSendPicker = () => {
    setRecipient('');
    setSelectedLivePlayer(null);
    setFriendSearch('');
    setLiveSearchResults([]);
    setErrorMsg(null);
    setSendModalStep('pick');
    setSendModalOpen(true);
  };

  const bonusTitle = featuredBonusGame?.name || '[🎄] RIVALS';
  const bonusIcon = featuredBonusGame?.iconUrl || featuredBonusGame?.thumbnailUrl || null;
  const bonusBackdrop = featuredBonusGame?.thumbnailUrl || featuredBonusGame?.iconUrl || null;

  const handleReviewTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanRecipient = recipient.trim();
    if (!cleanRecipient || cleanRecipient.length < 2) {
      setErrorMsg('Please select a friend to send Robux to.');
      return;
    }
    if (cleanRecipient.toLowerCase() === username.toLowerCase()) {
      setErrorMsg('You cannot transfer simulated Robux to your own username.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || !Number.isInteger(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid whole number greater than 0.');
      return;
    }
    if (parsedAmount > robuxBalance) {
      setErrorMsg('Insufficient simulated Robux balance. You can buy a package first!');
      return;
    }

    setSendModalStep('confirm');
  };

  const handleConfirmTransfer = () => {
    const res = onSendTransfer(recipient, parsedAmount, note);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Transfer failed.');
      setSendModalStep('amount');
      return;
    }
    setLastSentAmount(parsedAmount);
    setRecipient('');
    setSelectedLivePlayer(null);
    setFriendSearch('');
    setLiveSearchResults([]);
    setAmountInput('100');
    setNote('');
    setErrorMsg(null);
    setSendModalStep('sent');
  };

  const handleConfirmPurchase = () => {
    if (!pendingPurchase) return;
    onBuyRobux(
      pendingPurchase.amount,
      pendingPurchase.label,
      pendingPurchase.priceLabel,
      pendingPurchase.plusPlan,
    );
    setJustPurchasedAmount(pendingPurchase.amount);
    setPendingPurchase(null);
  };

  const handleRedeemSimulatedCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = giftCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setGiftCodeMsg('Enter a simulated code (e.g. SIM500 or ROBLOX1000).');
      return;
    }
    const reward = cleaned.includes('1000') ? 1000 : cleaned.includes('2500') ? 2500 : 500;
    onBuyRobux(reward, `Gift Card (${cleaned})`, 'Redeemed (Sim)');
    setGiftCode('');
    setGiftCodeMsg(`Credited +${reward.toLocaleString()} R$ (Simulated) to your wallet!`);
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (historyFilter === 'purchases' && tx.type !== 'robux_purchase') return false;
    if (
      historyFilter === 'transfers' &&
      tx.type !== 'transfer_sent' &&
      tx.type !== 'transfer_received'
    ) {
      return false;
    }
    if (historyFilter === 'gifts' && tx.type !== 'gift_sent') return false;
    if (historyFilter === 'rewards' && tx.type !== 'game_reward' && tx.type !== 'daily_bonus') {
      return false;
    }
    const q = historySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      tx.recipientName.toLowerCase().includes(q) ||
      tx.senderName.toLowerCase().includes(q) ||
      tx.note.toLowerCase().includes(q)
    );
  });

  const formatTxLabel = (tx: Transaction) => {
    switch (tx.type) {
      case 'robux_purchase':
        return 'Simulated Purchase';
      case 'transfer_sent':
        return 'Simulator Transfer';
      case 'transfer_received':
        return 'Simulator Received';
      case 'gift_sent':
        return 'Simulated Gift';
      case 'game_reward':
        return 'Mini-Game Reward';
      case 'daily_bonus':
        return 'Daily Bonus';
    }
  };

  const renderPackageRow = (pkg: RobuxPackage, isLast: boolean) => (
    <div
      key={pkg.id}
      className={`flex items-center justify-between gap-3 px-4 sm:px-6 py-4 ${
        isLast ? '' : 'border-b border-neutral-200 dark:border-[#26282E]'
      }`}
    >
      <div className="flex items-center flex-wrap gap-2.5 sm:gap-3.5 min-w-0">
        <div className="inline-flex items-center gap-2 text-neutral-900 dark:text-white">
          <RobuxIcon className="w-6 h-6 shrink-0" />
          <span className="font-display font-extrabold text-xl sm:text-2xl tracking-tight tabular-nums">
            {pkg.amount.toLocaleString()}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-sm sm:text-base text-neutral-400 dark:text-[#7E828E] line-through tabular-nums">
          <RobuxIcon className="w-4 h-4 shrink-0 opacity-70" />
          {pkg.baseAmount.toLocaleString()}
        </span>

        <span className="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-[#2A2D35] text-[11px] sm:text-xs font-semibold text-neutral-700 dark:text-[#D4D6DC] tabular-nums whitespace-nowrap">
          + {pkg.bonusMore.toLocaleString()} more
        </span>

        {pkg.forYou && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-[#2A2D35] text-[11px] sm:text-xs font-semibold text-neutral-800 dark:text-neutral-200 whitespace-nowrap">
            <Star className="w-3 h-3 fill-current" />
            For you
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() =>
          setPendingPurchase({
            amount: pkg.amount,
            label: `${pkg.amount.toLocaleString()} Robux Package`,
            priceLabel: pkg.priceLabel,
            bonusNote: pkg.includesBonusItem ? `Includes ${bonusTitle} RPG Bundle! (Sim)` : undefined,
          })
        }
        className={`h-10 sm:h-11 min-w-[118px] sm:min-w-[152px] px-4 rounded-xl text-sm font-bold tabular-nums transition-colors shrink-0 ${
          pkg.forYou
            ? 'bg-[#335FFF] hover:bg-[#264EE6] text-white shadow-sm'
            : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-900 dark:bg-[#2D3039] dark:hover:bg-[#383C47] dark:text-white'
        }`}
      >
        {pkg.priceLabel}
      </button>
    </div>
  );

  return (
    <div className="min-h-full bg-[#F2F4F5] dark:bg-[#121215] -m-4 sm:-m-6 lg:-mx-8 lg:-my-6 pb-16">
      {/* Top Status Strip + Hero with Subtle Wireframe Wave Pattern */}
      <div className="relative overflow-hidden bg-white dark:bg-[#121215] border-b border-neutral-200/70 dark:border-[#1E2026]">
        {/* Subtle Decorative Mesh Background */}
        <svg
          viewBox="0 0 1200 280"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-25 dark:opacity-35 text-neutral-300 dark:text-[#2D303A]"
          aria-hidden="true"
        >
          {Array.from({ length: 11 }).map((_, idx) => {
            const y = 30 + idx * 22;
            return (
              <path
                key={idx}
                d={`M0 ${y} Q 300 ${y - 45 + idx * 4}, 600 ${y + 18} T 1200 ${y - 10}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            );
          })}
          {Array.from({ length: 18 }).map((_, idx) => {
            const x = idx * 70;
            return (
              <path
                key={`v-${idx}`}
                d={`M${x} 0 Q ${x + 35} 140, ${x - 20} 280`}
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            );
          })}
        </svg>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-8 pt-4 pb-10 sm:pb-12">
          {/* Top Row: Top-Right [RobuxIcon Balance | ↑ Send] Pill */}
          <div className="flex items-center justify-end mb-8 sm:mb-10">
            <div className="flex items-center gap-2 ml-auto">
              {/* Exact Top-Right Pill from Screenshot 1: [RobuxIcon Balance | ↑ Send] */}
              <div className="inline-flex items-center gap-2.5 pl-3.5 pr-1.5 py-1.5 rounded-full bg-neutral-100 dark:bg-[#1F2128] border border-neutral-200 dark:border-[#2E313B] shadow-sm">
                <div className="inline-flex items-center gap-1.5 text-neutral-900 dark:text-white">
                  <RobuxIcon className="w-4 h-4 shrink-0" />
                  <span className="font-display font-bold text-sm tabular-nums">
                    {robuxBalance.toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={openSendPicker}
                  className="h-7 px-3 rounded-full bg-white hover:bg-neutral-200 dark:bg-[#31343F] dark:hover:bg-[#3C404D] text-neutral-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Send
                </button>
              </div>
            </div>
          </div>

          {/* Hero Title */}
          <div className="text-center max-w-xl mx-auto">
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-neutral-900 dark:text-white leading-[1.1]">
              Enjoy up to 25%
              <br />
              more Robux
            </h1>
          </div>
        </div>
      </div>

      {/* Main Centered Shop Content */}
      <div className="max-w-[740px] mx-auto px-4 sm:px-6 pt-7 space-y-9">
        {/* Post-purchase quick prompt */}
        {justPurchasedAmount !== null && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {justPurchasedAmount > 0
                  ? `Added +${justPurchasedAmount.toLocaleString()} R$ (Simulated) to your wallet.`
                  : 'Your simulated Plus plan is now active.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setJustPurchasedAmount(null);
                  openSendPicker();
                }}
                className="h-8 px-3 rounded-lg bg-[#00B06F] hover:bg-[#009960] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Send Robux
              </button>
              <button
                type="button"
                onClick={() => setJustPurchasedAmount(null)}
                className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white px-1.5"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Section 1: Bonus item we picked for you */}
        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg sm:text-xl text-neutral-900 dark:text-white">
            Bonus item we picked for you
          </h2>

          <div className="rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] overflow-hidden shadow-sm">
            {/* Game Bonus Banner */}
            <div className="relative h-24 sm:h-28 overflow-hidden bg-gradient-to-r from-[#2B2F3A] via-[#3A2F35] to-[#1F2430] border-b border-neutral-200 dark:border-[#26282E]">
              {bonusBackdrop && (
                <img
                  src={bonusBackdrop}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover opacity-35 blur-[2px] scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#17191E]/90 via-[#17191E]/65 to-[#17191E]/45" />

              <div className="relative h-full px-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-[#242730] border-2 border-white/20 shrink-0 flex items-center justify-center">
                    <img
                      src="/assets/aistudio/Screenshot_2026-12-19_131015_c4752637.png"
                      alt={bonusTitle}
                      className="w-full h-full object-cover scale-[1.06]"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-sm sm:text-base text-white truncate">
                        {bonusTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => setBonusInfoOpen((prev) => !prev)}
                        aria-label="Bonus item info"
                        className="text-neutral-300 hover:text-white shrink-0"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-neutral-300 mt-0.5">
                      RPG Bundle!
                    </p>
                  </div>
                </div>

                {bonusInfoOpen && (
                  <div className="hidden sm:block max-w-xs text-[11px] text-neutral-200 bg-black/55 px-3 py-1.5 rounded-lg border border-white/15">
                    Simulated bonus bundle included when choosing any package in this tier.
                  </div>
                )}
              </div>
            </div>

            <div>
              {BONUS_PICKED_PACKAGES.map((pkg, idx) =>
                renderPackageRow(pkg, idx === BONUS_PICKED_PACKAGES.length - 1),
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Robux packages */}
        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg sm:text-xl text-neutral-900 dark:text-white">
            Robux packages
          </h2>

          <div className="rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] overflow-hidden shadow-sm">
            {STANDARD_ROBUX_PACKAGES.map((pkg, idx) =>
              renderPackageRow(pkg, idx === STANDARD_ROBUX_PACKAGES.length - 1),
            )}
          </div>
        </section>

        {/* Section 3: New on Roblox (Plus Plans) */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-neutral-900 dark:text-white">
              <PlusHexIcon className="w-6 h-6" />
              <h2 className="font-display font-bold text-lg sm:text-xl">
                New on Roblox
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setPlusLearnMoreOpen((prev) => !prev)}
              className="text-xs sm:text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4"
            >
              {plusLearnMoreOpen ? 'Hide details' : 'Learn more'}
            </button>
          </div>

          {plusLearnMoreOpen && (
            <div className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-4 text-xs sm:text-sm text-neutral-600 dark:text-[#A1A5AE] leading-relaxed">
              Roblox Plus plans here are <strong className="text-neutral-900 dark:text-white">simulated memberships</strong> inside My Roblox Simulator. Selecting Plus 500 or Plus 1000 instantly adds the simulated monthly Robux grant to your local balance.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {PLUS_PLANS.map((plan) => {
              const isCurrent = plusPlan === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl bg-white dark:bg-[#191B1F] border p-4 sm:p-5 flex flex-col justify-between gap-5 ${
                    isCurrent
                      ? 'border-[#335FFF] ring-1 ring-[#335FFF]/40'
                      : 'border-neutral-200 dark:border-[#26282E]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-neutral-900 dark:text-white leading-snug">
                        {plan.title}
                      </h3>
                      <div className="text-right shrink-0">
                        {plan.originalPrice && (
                          <span className="text-xs text-neutral-400 dark:text-[#7E828E] line-through mr-1.5 tabular-nums">
                            {plan.originalPrice}
                          </span>
                        )}
                        <span className="text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
                          {plan.priceLabel}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2.5">
                      {plan.perks.map((perk, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-xs sm:text-[13px] text-neutral-700 dark:text-[#D4D6DC] leading-snug"
                        >
                          <span className="mt-0.5 text-neutral-500 dark:text-[#A1A5AE] shrink-0">
                            {perk.icon === 'tag' && <Tag className="w-4 h-4" />}
                            {perk.icon === 'game' && <Gamepad2 className="w-4 h-4" />}
                            {perk.icon === 'robux' && <RobuxIcon className="w-4 h-4" />}
                            {perk.icon === 'paint' && <Paintbrush className="w-4 h-4" />}
                            {perk.icon === 'plus' && <PlusHexIcon className="w-4 h-4" />}
                            {perk.icon === 'piggy' && <PiggyBank className="w-4 h-4" />}
                          </span>
                          <span>{perk.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPendingPurchase({
                        amount: plan.monthlyRobux,
                        label: `${plan.title} Membership`,
                        priceLabel: plan.buttonLabel,
                        bonusNote:
                          plan.monthlyRobux > 0
                            ? `Includes +${plan.monthlyRobux.toLocaleString()} R$ (Simulated) instant credit`
                            : 'Unlocks simulated Plus perks',
                        plusPlan: plan.id,
                      })
                    }
                    className={`w-full h-10 rounded-xl text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                      isCurrent
                        ? 'bg-[#335FFF] text-white'
                        : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-900 dark:bg-[#2D3039] dark:hover:bg-[#383C47] dark:text-white'
                    }`}
                  >
                    {isCurrent ? `Active · ${plan.buttonLabel}` : plan.buttonLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: FAQ */}
        <section className="space-y-3 pt-1">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-neutral-900 dark:text-white">
            FAQ
          </h2>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item) => {
              const isOpen = Boolean(openFaqIds[item.id]);
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFaqIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <span className="font-display font-semibold text-sm sm:text-[15px] text-neutral-900 dark:text-white">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-neutral-100 dark:border-[#24262C] space-y-3">
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-[#A1A5AE] leading-relaxed">
                        {item.answer}
                      </p>

                      {item.id === 'redeem' && (
                        <form onSubmit={handleRedeemSimulatedCode} className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={giftCode}
                            onChange={(e) => {
                              setGiftCode(e.target.value);
                              setGiftCodeMsg(null);
                            }}
                            placeholder="Enter simulated code (e.g. SIM500)"
                            className="flex-1 h-9 px-3 rounded-lg bg-neutral-100 dark:bg-[#121215] border border-neutral-200 dark:border-[#2E313A] text-xs text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="h-9 px-4 rounded-lg bg-[#335FFF] hover:bg-[#264EE6] text-white text-xs font-semibold whitespace-nowrap"
                          >
                            Redeem (Sim)
                          </button>
                        </form>
                      )}

                      {item.id === 'redeem' && giftCodeMsg && (
                        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          {giftCodeMsg}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Daily Bonus & Quick Send Bar */}
        <div className="rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#26282E] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="font-display font-bold text-sm text-neutral-900 dark:text-white">
              Simulated Robux Wallet Tools
            </p>
            <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
              Claim daily free simulated Robux, send to friends, or inspect your full transaction ledger.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClaimDaily}
              disabled={!canClaimDaily}
              className="h-9 px-3.5 rounded-xl bg-[#00B06F] hover:bg-[#009960] disabled:bg-neutral-200 dark:disabled:bg-[#26282E] disabled:text-neutral-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {canClaimDaily ? 'Daily +250 R$' : 'Daily Claimed'}
            </button>
            <button
              type="button"
              onClick={openSendPicker}
              className="h-9 px-3.5 rounded-xl bg-[#335FFF] hover:bg-[#264EE6] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Send Robux
            </button>
          </div>
        </div>
      </div>

      {/* Simulated Purchase Confirmation Modal */}
      {pendingPurchase && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPendingPurchase(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#2E313B] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block px-2 py-0.5 rounded-md bg-[#335FFF]/15 text-[#335FFF] dark:text-[#6B8AFF] text-[11px] font-semibold mb-1.5">
                  Simulated Checkout · No Real Charge
                </span>
                <h3 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
                  Confirm Simulated Purchase
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingPurchase(null)}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-neutral-100 dark:bg-[#121215] border border-neutral-200 dark:border-[#26282E] p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-[#A1A5AE]">Item</span>
                <span className="font-semibold text-neutral-900 dark:text-white text-right">
                  {pendingPurchase.label}
                </span>
              </div>
              {pendingPurchase.amount > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500 dark:text-[#A1A5AE]">Simulated Credit</span>
                  <span className="inline-flex items-center gap-1.5 font-display font-bold text-neutral-900 dark:text-white tabular-nums">
                    <RobuxIcon className="w-4 h-4" />+{pendingPurchase.amount.toLocaleString()} R$
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-[#A1A5AE]">Simulated Price</span>
                <span className="font-semibold text-neutral-900 dark:text-white tabular-nums">
                  {pendingPurchase.priceLabel}
                </span>
              </div>
              {pendingPurchase.bonusNote && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 pt-1 border-t border-neutral-200 dark:border-[#26282E]">
                  {pendingPurchase.bonusNote}
                </p>
              )}
            </div>

            <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] leading-relaxed">
              This is a simulator-only purchase saved locally in your browser. No real money, credit card, or real Roblox account is billed.
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPendingPurchase(null)}
                className="flex-1 h-10 rounded-xl bg-neutral-200 hover:bg-neutral-300 dark:bg-[#2A2D35] dark:hover:bg-[#353842] text-neutral-900 dark:text-white text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="flex-1 h-10 rounded-xl bg-[#335FFF] hover:bg-[#264EE6] text-white text-sm font-semibold"
              >
                Buy (Simulated)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Robux Modal (matching Roblox Send Robux popup) */}
      {sendModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSendModalOpen(false);
              setSendModalStep('pick');
            }
          }}
        >
          <div className="w-full max-w-[460px] rounded-3xl bg-white dark:bg-[#191B1F] border border-neutral-200/80 dark:border-[#2E313B] p-6 shadow-2xl space-y-5 max-h-[85vh] flex flex-col">
            {/* Header Row: [PlusIcon Send Robux] ... [RobuxIcon Balance] [X] */}
            <div
              className={`flex items-center justify-between gap-3 shrink-0 ${
                sendModalStep !== 'pick'
                  ? 'pb-4 border-b border-neutral-200 dark:border-white/10'
                  : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="w-6 h-6 text-neutral-900 dark:text-white shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M5.4 18.2L4.2 17.5C3.5 17.1 3.1 16.3 3.1 15.5V8.5C3.1 7.7 3.5 6.9 4.2 6.5L10.8 2.7C11.5 2.3 12.5 2.3 13.2 2.7L19.8 6.5C20.5 6.9 20.9 7.7 20.9 8.5V15.5C20.9 16.3 20.5 17.1 19.8 17.5L13.2 21.3C12.5 21.7 11.5 21.7 10.8 21.3L9.4 20.5C8.9 20.2 8.6 19.6 8.6 19V10.6C8.6 9.3 9.7 8.2 11 8.2H13.4C14.9 8.2 16 9.3 16 10.8V12.1C16 13.5 14.9 14.6 13.5 14.6H12"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <h3 className="font-display font-bold text-xl tracking-tight text-neutral-900 dark:text-white truncate">
                  Send Robux
                </h3>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral-900 dark:text-white tabular-nums">
                  <RobuxIcon className="w-4 h-4 shrink-0" />
                  {robuxBalance.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSendModalOpen(false);
                    setSendModalStep('pick');
                  }}
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#2A2D35] transition-colors"
                  aria-label="Close send modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {sendModalStep === 'pick' ? (
              <div className="flex flex-col min-h-0 space-y-4">
                {/* Pill Search Input */}
                <div className="relative shrink-0">
                  <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    placeholder="Search"
                    aria-label="Search friends"
                    autoFocus
                    className="w-full h-10 pl-10 pr-4 rounded-full bg-white dark:bg-[#121215] border border-neutral-300 dark:border-[#343844] text-sm text-neutral-900 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Friends (when idle) or Live Roblox Players (when searching) */}
                <div className="overflow-y-auto -mx-2 px-2 space-y-3 max-h-[340px]">
                  {!isSearchingPlayers ? (
                    <div className="space-y-1">
                      <p className="font-display font-bold text-sm text-neutral-900 dark:text-white px-2">
                        My friends ({friends.length})
                      </p>
                      {friends.length === 0 ? (
                        <p className="text-sm text-neutral-500 dark:text-[#A1A5AE] px-2 py-4 text-center">
                          No friends added yet.
                        </p>
                      ) : (
                        friends.map((friend) => (
                          <button
                            key={friend.id}
                            type="button"
                            onClick={() => {
                              setSelectedLivePlayer(null);
                              setRecipient(friend.username);
                              setAmountInput('');
                              setErrorMsg(null);
                              setSendModalStep('amount');
                            }}
                            className="w-full flex items-center gap-3.5 px-2 py-2 rounded-2xl hover:bg-neutral-100 dark:hover:bg-[#25272F] text-left transition-colors"
                          >
                            <AvatarView
                              style={friend.avatarStyle}
                              bgColor={friend.avatarBgColor}
                              imageUrl={friend.avatarHeadshotUrl}
                              alt={friend.displayName}
                              size="md"
                              className="!w-11 !h-11 !rounded-full shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-display font-semibold text-sm text-neutral-900 dark:text-white truncate">
                                {friend.displayName}
                              </p>
                              {friend.displayName !== friend.username && (
                                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] truncate">
                                  @{friend.username}
                                </p>
                              )}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  ) : friendSearch.trim().length < 2 ? (
                    <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] px-2 py-5 text-center">
                      Type at least 2 characters to search Roblox players.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between px-2">
                        <p className="font-display font-bold text-sm text-neutral-900 dark:text-white">
                          Roblox players
                        </p>
                        {loadingLiveSearch && (
                          <Loader2 className="w-4 h-4 text-neutral-500 animate-spin" />
                        )}
                      </div>

                      {loadingLiveSearch && liveSearchResults.length === 0 ? (
                        <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] px-2 py-4 text-center">
                          Searching Roblox players…
                        </p>
                      ) : liveSearchResults.length > 0 ? (
                        liveSearchResults.map((player) => (
                          <button
                            key={player.id}
                            type="button"
                            onClick={() => {
                              setSelectedLivePlayer(player);
                              setRecipient(player.name);
                              setAmountInput('');
                              setErrorMsg(null);
                              setSendModalStep('amount');
                            }}
                            className="w-full flex items-center gap-3.5 px-2 py-2 rounded-2xl hover:bg-neutral-100 dark:hover:bg-[#25272F] text-left transition-colors"
                          >
                            {player.avatarHeadshotUrl ? (
                              <img
                                src={player.avatarHeadshotUrl}
                                alt={player.displayName}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-full object-cover bg-neutral-200 dark:bg-[#2B2D33] shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-neutral-200 dark:bg-[#343844] flex items-center justify-center text-sm font-bold text-neutral-700 dark:text-white shrink-0">
                                {player.displayName.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-display font-semibold text-sm text-neutral-900 dark:text-white flex items-center gap-1 min-w-0">
                                <span className="truncate">{player.displayName}</span>
                                {player.hasVerifiedBadge && (
                                  <BadgeCheck className="w-4 h-4 text-[#0066FF] shrink-0" />
                                )}
                              </p>
                              <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] truncate">
                                @{player.name}
                              </p>
                            </div>
                          </button>
                        ))
                      ) : (
                        <p className="text-xs text-neutral-500 dark:text-[#A1A5AE] px-2 py-5 text-center">
                          {liveSearchRateLimited
                            ? 'Roblox search is temporarily busy. Try an exact username.'
                            : `No players found for "${friendSearch.trim()}".`}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : sendModalStep === 'sent' ? (
              <div className="flex flex-col items-center text-center pt-6 pb-1 space-y-6">
                <div className="w-[74px] h-[74px] rounded-full border-[3px] border-neutral-900 dark:border-white flex items-center justify-center">
                  <Check className="w-9 h-9 text-neutral-900 dark:text-white stroke-[3]" />
                </div>

                <p className="font-display font-medium text-sm text-neutral-900 dark:text-white">
                  You sent {lastSentAmount.toLocaleString()} Robux
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSendModalOpen(false);
                    setSendModalStep('pick');
                  }}
                  className="w-full h-12 rounded-xl bg-[#2B5AE6] hover:bg-[#234CCE] text-white font-display font-bold text-base transition-colors"
                >
                  OK
                </button>
              </div>
            ) : sendModalStep === 'confirm' ? (
              <div className="flex flex-col space-y-5">
                {/* Centered Recipient Summary */}
                <div className="flex flex-col items-center text-center pt-1">
                  {selectedFriendObj ? (
                    <AvatarView
                      style={selectedFriendObj.avatarStyle}
                      bgColor={selectedFriendObj.avatarBgColor}
                      imageUrl={selectedFriendObj.avatarHeadshotUrl}
                      alt={selectedFriendObj.displayName}
                      size="lg"
                      className="!w-20 !h-20 !rounded-full"
                    />
                  ) : activeRecipientAvatarUrl ? (
                    <img
                      src={activeRecipientAvatarUrl}
                      alt={activeRecipientDisplayName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-full object-cover bg-neutral-200 dark:bg-[#343844]"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-neutral-200 dark:bg-[#343844] flex items-center justify-center text-2xl font-bold text-neutral-700 dark:text-white">
                      {activeRecipientDisplayName.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <p className="mt-3 font-display font-bold text-lg tracking-tight text-neutral-900 dark:text-white uppercase leading-tight inline-flex items-center gap-1.5">
                    <span>{activeRecipientDisplayName}</span>
                    {selectedLivePlayer?.hasVerifiedBadge && (
                      <BadgeCheck className="w-5 h-5 text-[#0066FF] shrink-0" />
                    )}
                  </p>
                  <p className="text-xs font-medium text-neutral-500 dark:text-[#A1A5AE] mt-0.5">
                    @{activeRecipientUsername}
                  </p>

                  <div className="mt-3 flex flex-col items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-[#C5C8D1]">
                    <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 shrink-0 text-neutral-500 dark:text-[#A1A5AE]" />
                        Connected 1 year
                      </span>
                      <span aria-hidden="true" className="text-neutral-400 dark:text-neutral-600">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 shrink-0 text-neutral-500 dark:text-[#A1A5AE]" />
                        0 mutual Connections
                      </span>
                    </div>
                    {(loadingJoinYear || recipientJoinYear) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 shrink-0 text-neutral-500 dark:text-[#A1A5AE]" />
                        {recipientJoinYear ? `Joined in ${recipientJoinYear}` : 'Joined in …'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Big Amount Display Card */}
                <div className="rounded-2xl bg-neutral-100 dark:bg-[#22262E] py-7 px-4 flex flex-col items-center justify-center gap-2">
                  <div className="flex items-center justify-center gap-3">
                    <RobuxIcon className="w-9 h-9 text-neutral-900 dark:text-white shrink-0" />
                    <span className="font-display font-extrabold text-4xl tracking-tight text-neutral-900 dark:text-white tabular-nums">
                      {parsedAmount.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-neutral-600 dark:text-[#A1A5AE]">
                    The recipient will get {parsedAmount.toLocaleString()} Robux.
                  </p>
                </div>

                {/* Send | Edit Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmTransfer}
                    className="h-12 rounded-xl bg-[#00A2FF] hover:bg-[#0090E6] text-white font-display font-bold text-base transition-colors"
                  >
                    Send
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setSendModalStep('amount');
                    }}
                    className="h-12 rounded-xl bg-neutral-200 hover:bg-neutral-300 dark:bg-[#2E323B] dark:hover:bg-[#3A3F4B] text-neutral-900 dark:text-white font-display font-bold text-base transition-colors"
                  >
                    Edit
                  </button>
                </div>

                {/* Disclaimer Footer */}
                <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-[#A1A5AE]">
                  You need an age check or parental consent to send Robux.
                  <br />
                  Once you send you cannot cancel.
                </p>
              </div>
            ) : (
              <form onSubmit={handleReviewTransfer} className="flex flex-col space-y-5">
                {/* ← Back */}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setSendModalStep('pick');
                  }}
                  className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-700 hover:text-neutral-900 dark:text-neutral-200 dark:hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                {/* Centered Recipient Avatar + Display Name */}
                <div className="flex flex-col items-center gap-2.5 pt-1">
                  {selectedFriendObj ? (
                    <AvatarView
                      style={selectedFriendObj.avatarStyle}
                      bgColor={selectedFriendObj.avatarBgColor}
                      imageUrl={selectedFriendObj.avatarHeadshotUrl}
                      alt={selectedFriendObj.displayName}
                      size="lg"
                      className="!w-20 !h-20 !rounded-full ring-1 ring-neutral-300 dark:ring-white/25"
                    />
                  ) : activeRecipientAvatarUrl ? (
                    <img
                      src={activeRecipientAvatarUrl}
                      alt={activeRecipientDisplayName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-full object-cover bg-neutral-200 dark:bg-[#343844] ring-1 ring-neutral-300 dark:ring-white/25"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-neutral-200 dark:bg-[#343844] ring-1 ring-neutral-300 dark:ring-white/25 flex items-center justify-center text-2xl font-bold text-neutral-700 dark:text-white">
                      {activeRecipientDisplayName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <p className="font-display font-bold text-base tracking-tight text-neutral-900 dark:text-white uppercase inline-flex items-center gap-1.5">
                    <span>{activeRecipientDisplayName}</span>
                    {selectedLivePlayer?.hasVerifiedBadge && (
                      <BadgeCheck className="w-4 h-4 text-[#0066FF] shrink-0" />
                    )}
                  </p>
                </div>

                {/* Big Centered Robux Amount Input */}
                <div className="flex items-center justify-center gap-2.5 py-2">
                  <RobuxIcon className="w-9 h-9 text-neutral-900 dark:text-white shrink-0" />
                  <input
                    id="modal-transfer-amount"
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    aria-label="Robux amount to send"
                    value={amountInput}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/[^\d]/g, '').slice(0, 9);
                      setAmountInput(digitsOnly);
                      setErrorMsg(null);
                    }}
                    placeholder=""
                    style={{ width: `${Math.max(2, amountInput.length + 1)}ch` }}
                    className="max-w-[220px] bg-transparent border-none text-4xl font-display font-extrabold text-neutral-900 dark:text-white tabular-nums focus:outline-none caret-neutral-900 dark:caret-white"
                  />
                </div>

                {/* 4 Preset Pills: 25 | 50 | 100 | 200 */}
                <div className="grid grid-cols-4 gap-2.5">
                  {[25, 50, 100, 200].map((preset) => {
                    const isSelected = amountInput === String(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmountInput(String(preset));
                          setErrorMsg(null);
                        }}
                        className={`h-11 rounded-xl border inline-flex items-center justify-center gap-1.5 text-sm font-bold tabular-nums transition-colors ${
                          isSelected
                            ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-[#121215] dark:border-white'
                            : 'bg-neutral-100/80 text-neutral-900 border-neutral-300 hover:bg-neutral-200 dark:bg-[#2B2F36] dark:text-white dark:border-white/25 dark:hover:bg-[#353A44]'
                        }`}
                      >
                        <RobuxIcon className="w-4 h-4 shrink-0" />
                        <span>{preset}</span>
                      </button>
                    );
                  })}
                </div>

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Full-width Sky Blue Next Button + Caption */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    className="w-full h-12 rounded-xl bg-[#00A2FF] hover:bg-[#0090E6] text-white font-display font-bold text-base transition-colors"
                  >
                    Next
                  </button>
                  <p className="text-center text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                    Robux are sent instantly with no fees
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Transaction Activity Modal */}
      {historyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHistoryModalOpen(false);
          }}
        >
          <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#191B1F] border border-neutral-200 dark:border-[#2E313B] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-neutral-200 dark:border-[#26282E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-neutral-900 dark:text-white">
                  Simulated Robux Activity
                </h3>
                <p className="text-xs text-neutral-500 dark:text-[#A1A5AE]">
                  Local simulator purchases, sends, gifts, and rewards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white self-end sm:self-auto"
                aria-label="Close activity"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-neutral-200 dark:border-[#26282E] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#121215] overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'purchases', label: 'Purchases' },
                    { id: 'transfers', label: 'Sent' },
                    { id: 'gifts', label: 'Gifts' },
                    { id: 'rewards', label: 'Rewards' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      historyFilter === tab.id
                        ? 'bg-white dark:bg-[#25272D] text-neutral-900 dark:text-white shadow-xs'
                        : 'text-neutral-600 dark:text-[#A1A5AE]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search ledger..."
                  aria-label="Search transaction history"
                  className="w-full h-8 pl-8 pr-3 text-xs rounded-lg bg-neutral-100 dark:bg-[#121215] text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1">
              {filteredTransactions.length === 0 ? (
                <div className="py-12 px-6 text-center text-sm text-neutral-500 dark:text-[#A1A5AE]">
                  No simulated transactions match this filter yet.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-[#26282E] text-xs font-semibold text-neutral-500 dark:text-[#A1A5AE]">
                      <th className="py-3 px-5">Type</th>
                      <th className="py-3 px-4">Counterparty</th>
                      <th className="py-3 px-4">Details</th>
                      <th className="py-3 px-5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-[#24262C] text-sm">
                    {filteredTransactions.map((tx) => {
                      const isOutbound = tx.type === 'transfer_sent' || tx.type === 'gift_sent';
                      return (
                        <tr
                          key={tx.id}
                          className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-3 px-5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                              {isOutbound ? (
                                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500" />
                              ) : (
                                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              )}
                              {formatTxLabel(tx)}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs font-medium text-neutral-800 dark:text-neutral-200">
                            {isOutbound ? `@${tx.recipientName}` : tx.senderName}
                          </td>
                          <td className="py-3 px-4 text-xs text-neutral-600 dark:text-[#A1A5AE] max-w-xs truncate">
                            {tx.note}
                          </td>
                          <td
                            className={`py-3 px-5 whitespace-nowrap text-right font-mono text-xs font-bold tabular-nums ${
                              isOutbound
                                ? 'text-neutral-900 dark:text-neutral-100'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isOutbound ? '-' : '+'}
                            {tx.amount.toLocaleString()} R$
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
