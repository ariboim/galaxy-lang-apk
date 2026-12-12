import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  Flag,
  Globe,
  Languages,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { LANGUAGES } from "../data/languages";
import { getVirtualKeyboardConfig } from "../data/virtualKeyboards";
import {
  checkClubSentence,
  deleteClubMessage,
  fetchClubAvatars,
  fetchClubBootstrap,
  fetchClubMessages,
  isClubMessageSameLanguage,
  moderateClubUser,
  sendClubHeartbeat,
  sendClubMessage,
  translateClubMessage,
} from "../services/clubService";
import type {
  ClubBlockedPeer,
  ClubChannelType,
  ClubDailyTopic,
  ClubDeepLinkTarget,
  ClubDirectThreadSummary,
  ClubMessage,
  ClubOnlineMember,
  ClubSentenceCheckResult,
  ClubTranslationResult,
  LanguageItem,
} from "../types";
import {
  ProtectedAvatarViewerModal,
  ProtectedProfileAvatar,
} from "./ProtectedProfileAvatar";
import {
  applyVirtualBackspace,
  applyVirtualKeyInsertion,
  TutorVirtualKeyboard,
} from "./TutorVirtualKeyboard";
import {
  enableUserPushNotifications,
  fetchUserNotificationStatus,
  getBrowserNotificationPermission,
  isPushSupportedInBrowser,
  syncExistingPushSubscriptionSilently,
} from "../services/notificationService";
import { playClubMessageSound } from "../utils/notificationSound";

interface SuperlingoClubViewProps {
  activeLanguage: LanguageItem;
  isKidsMode?: boolean;
  userName?: string;
  userEmail?: string;
  userPhotoDataUrl?: string;
  initialDeepLink?: ClubDeepLinkTarget | null;
  onDeepLinkConsumed?: () => void;
  onBack: () => void;
}

const REPORT_REASONS = [
  { id: "spam", label: "Spam atau promosi berulang" },
  { id: "harassment", label: "Kata kasar / pelecehan" },
  { id: "inappropriate", label: "Konten tidak pantas" },
  { id: "other", label: "Pelanggaran komunitas lainnya" },
];

const HEARTBEAT_INTERVAL_MS = 25_000;
const DELTA_POLL_INTERVAL_MS = 5_000;

function formatTimeClock(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

const CLUB_ADMIN_EMAILS = new Set(["bca.ccpl@gmail.com"]);

function isClubAdminEmail(rawEmail: unknown): boolean {
  try {
    if (typeof rawEmail !== "string") return false;
    const normalized = rawEmail.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) return false;
    return CLUB_ADMIN_EMAILS.has(normalized);
  } catch {
    return false;
  }
}

function isClubAdminMessage(
  msg: ClubMessage | null | undefined,
  isSelf: boolean,
  selfEmail?: string,
  onlineMember?: ClubOnlineMember
): boolean {
  try {
    if (!msg) return false;
    if (msg.senderIsAdmin === true) return true;
    if (isClubAdminEmail(msg.senderEmail)) return true;
    if (onlineMember?.isAdmin === true || isClubAdminEmail(onlineMember?.email)) {
      return true;
    }
    if (isSelf && isClubAdminEmail(selfEmail)) return true;
    return false;
  } catch {
    return false;
  }
}

function getLanguageDisplay(code: string): {
  code: string;
  flag: string;
  name: string;
  tag: string;
} {
  const normalized = (code || "en").trim().toLowerCase();
  const found = LANGUAGES.find((l) => l.code === normalized);
  if (found) {
    const customTagMap: Record<string, string> = {
      ja: "JP",
      ko: "KR",
      zh: "CN",
    };
    return {
      code: found.code,
      flag: found.flag,
      name: found.name,
      tag: customTagMap[found.code] || found.code.toUpperCase(),
    };
  }
  return {
    code: normalized,
    flag: "🌐",
    name: normalized.toUpperCase(),
    tag: normalized.toUpperCase().slice(0, 3),
  };
}

function formatMentionHandle(name: string): string {
  const handle = (name || "Member")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^A-Za-z0-9_À-ž.-]/g, "")
    .slice(0, 24);
  return handle || "Member";
}

function mergeUniqueMessages(
  existing: ClubMessage[],
  incoming: ClubMessage[],
  mode: "prepend" | "append"
): ClubMessage[] {
  const byId = new Map<string, ClubMessage>();
  const combined =
    mode === "prepend" ? [...incoming, ...existing] : [...existing, ...incoming];
  for (const m of combined) {
    if (m?.id) byId.set(m.id, m);
  }
  return Array.from(byId.values()).sort((a, b) => a.createdAtMs - b.createdAtMs);
}

export function SuperlingoClubView({
  activeLanguage,
  isKidsMode = false,
  userName,
  userEmail,
  userPhotoDataUrl,
  initialDeepLink = null,
  onDeepLinkConsumed,
  onBack,
}: SuperlingoClubViewProps) {
  const [practiceLangCode, setPracticeLangCode] = useState<string>(
    activeLanguage.code
  );
  const practiceLang = useMemo(
    () =>
      LANGUAGES.find((l) => l.code === practiceLangCode) || activeLanguage,
    [activeLanguage, practiceLangCode]
  );

  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [selfUid, setSelfUid] = useState<string>("");
  const [selfName, setSelfName] = useState<string>(userName || "Member");
  const [dailyTopic, setDailyTopic] = useState<ClubDailyTopic | null>(null);
  const [topicCollapsed, setTopicCollapsed] = useState(false);

  const [channelType, setChannelType] = useState<ClubChannelType>(
    isKidsMode ? "dm" : "group"
  );
  const [activeDmPeer, setActiveDmPeer] = useState<{
    uid: string;
    name: string;
    langCode: string;
  } | null>(null);

  const [groupMessages, setGroupMessages] = useState<ClubMessage[]>([]);
  const [groupHasMore, setGroupHasMore] = useState(false);
  const [dmMessages, setDmMessages] = useState<ClubMessage[]>([]);
  const [dmHasMore, setDmHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadingDmRoom, setLoadingDmRoom] = useState(false);

  const [onlineMembers, setOnlineMembers] = useState<ClubOnlineMember[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [dmThreads, setDmThreads] = useState<ClubDirectThreadSummary[]>([]);
  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const [blockedPeers, setBlockedPeers] = useState<ClubBlockedPeer[]>([]);

  const [translateTargetLang, setTranslateTargetLang] = useState<string>("id");
  const [translationsByKey, setTranslationsByKey] = useState<
    Record<string, ClubTranslationResult>
  >({});
  const [translatingKeys, setTranslatingKeys] = useState<Record<string, boolean>>({});
  const [translationErrorsByKey, setTranslationErrorsByKey] = useState<
    Record<string, string>
  >({});
  const [hiddenTranslationKeys, setHiddenTranslationKeys] = useState<
    Record<string, boolean>
  >({});

  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [checkingSentence, setCheckingSentence] = useState(false);
  const [sentenceSuggestion, setSentenceSuggestion] =
    useState<ClubSentenceCheckResult | null>(null);
  const [pendingSubmitText, setPendingSubmitText] = useState<string | null>(null);
  const [approvedTexts, setApprovedTexts] = useState<Record<string, boolean>>({});
  const [composerFeedback, setComposerFeedback] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [membersModalTab, setMembersModalTab] = useState<"online" | "blocked">(
    "online"
  );
  const [activePeerMenu, setActivePeerMenu] = useState<{
    uid: string;
    name: string;
    langCode: string;
    messageId?: string;
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    uid: string;
    name: string;
    messageId?: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<string>("spam");
  const [moderatingBusy, setModeratingBusy] = useState(false);
  const [blockTarget, setBlockTarget] = useState<{
    uid: string;
    name: string;
  } | null>(null);
  const [deleteMessageTarget, setDeleteMessageTarget] = useState<{
    id: string;
    channelType: ClubChannelType;
    preview: string;
  } | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);

  const [avatarsByUid, setAvatarsByUid] = useState<Record<string, string>>({});
  const [viewerTarget, setViewerTarget] = useState<{
    uid: string;
    name: string;
    isOnline: boolean;
    subtitle: string;
  } | null>(null);

  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => getBrowserNotificationPermission());
  const [notifSubscribed, setNotifSubscribed] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false);
  const [notifBannerMessage, setNotifBannerMessage] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const isNearBottomRef = useRef(true);
  const forceScrollNextRef = useRef(true);
  const lastGroupCreatedAtRef = useRef<number>(0);
  const lastDmCreatedAtRef = useRef<number>(0);
  const avatarVersionsRef = useRef<Record<string, number>>({});
  const attemptedThreadAvatarUidsRef = useRef<Set<string>>(new Set());
  const lastConsumedDeepLinkNonceRef = useRef<number>(0);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const deletedMessageIdsRef = useRef<Set<string>>(new Set());
  const groupHistoryReadyRef = useRef(false);
  const dmReadyPeerUidRef = useRef<string | null>(null);
  const selfUidRef = useRef<string>("");
  const blockedSetRef = useRef<Set<string>>(new Set());

  const virtualKeyboard = useMemo(
    () => getVirtualKeyboardConfig(practiceLang.code),
    [practiceLang.code]
  );

  const blockedSet = useMemo(() => new Set(blockedUids), [blockedUids]);
  const onlineUidSet = useMemo(
    () => new Set(onlineMembers.map((m) => m.uid)),
    [onlineMembers]
  );
  const onlineMemberByUid = useMemo(
    () => new Map(onlineMembers.map((m) => [m.uid, m])),
    [onlineMembers]
  );

  useEffect(() => {
    selfUidRef.current = selfUid;
  }, [selfUid]);

  useEffect(() => {
    blockedSetRef.current = blockedSet;
  }, [blockedSet]);

  const recordSeenMessages = useCallback((messages: ClubMessage[] | undefined) => {
    if (!messages || messages.length === 0) return;
    for (const m of messages) {
      if (m?.id) {
        seenMessageIdsRef.current.add(m.id);
      }
    }
  }, []);

  const handleIncomingDeltaMessages = useCallback(
    (
      messages: ClubMessage[] | undefined,
      expectedChannel: ClubChannelType,
      expectedPeerUid?: string
    ) => {
      if (!messages || messages.length === 0) return;
      const roomReady =
        expectedChannel === "group"
          ? groupHistoryReadyRef.current
          : Boolean(expectedPeerUid && dmReadyPeerUidRef.current === expectedPeerUid);

      let hasNewFromOther = false;
      for (const m of messages) {
        if (!m?.id) continue;
        const alreadySeen = seenMessageIdsRef.current.has(m.id);
        seenMessageIdsRef.current.add(m.id);
        if (
          roomReady &&
          !alreadySeen &&
          m.senderUid &&
          m.senderUid !== selfUidRef.current &&
          !blockedSetRef.current.has(m.senderUid)
        ) {
          hasNewFromOther = true;
        }
      }
      if (hasNewFromOther) {
        playClubMessageSound();
      }
    },
    []
  );

  const openAvatarViewer = useCallback(
    (params: {
      uid: string;
      name: string;
      langCode?: string;
      isOnline?: boolean;
    }) => {
      const langMeta = params.langCode ? getLanguageDisplay(params.langCode) : null;
      setViewerTarget({
        uid: params.uid,
        name: params.name,
        isOnline:
          typeof params.isOnline === "boolean"
            ? params.isOnline
            : params.uid === selfUid || onlineUidSet.has(params.uid),
        subtitle: langMeta
          ? `${langMeta.flag} ${langMeta.name} · Member Premium`
          : "Member Premium Superlingo Club",
      });
    },
    [onlineUidSet, selfUid]
  );

  const currentMessages = useMemo(() => {
    const raw = channelType === "group" ? groupMessages : dmMessages;
    return raw.filter((m) => !blockedSet.has(m.senderUid));
  }, [blockedSet, channelType, dmMessages, groupMessages]);

  const currentHasMore = channelType === "group" ? groupHasMore : dmHasMore;

  useEffect(() => {
    const latestGroup = groupMessages[groupMessages.length - 1]?.createdAtMs || 0;
    lastGroupCreatedAtRef.current = latestGroup;
  }, [groupMessages]);

  useEffect(() => {
    const latestDm = dmMessages[dmMessages.length - 1]?.createdAtMs || 0;
    lastDmCreatedAtRef.current = latestDm;
  }, [dmMessages]);

  const scrollFeedToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    window.requestAnimationFrame(() => {
      const el = feedRef.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior });
      isNearBottomRef.current = true;
      setShowScrollToBottom(false);
    });
  }, []);

  const handleFeedScroll = useCallback(() => {
    const el = feedRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance < 130;
    isNearBottomRef.current = near;
    setShowScrollToBottom(!near && currentMessages.length > 0);
  }, [currentMessages.length]);

  useEffect(() => {
    if (currentMessages.length === 0) return;
    if (forceScrollNextRef.current || isNearBottomRef.current) {
      const behavior: ScrollBehavior = forceScrollNextRef.current
        ? "auto"
        : "smooth";
      forceScrollNextRef.current = false;
      scrollFeedToBottom(behavior);
    }
  }, [currentMessages, scrollFeedToBottom]);

  useEffect(() => {
    try {
      if (isKidsMode && channelType !== "dm") {
        setChannelType("dm");
      }
    } catch {
      // ignore
    }
  }, [channelType, isKidsMode]);

  const loadBootstrap = useCallback(async () => {
    setLoadingBootstrap(true);
    setBootstrapError(null);
    try {
      const data = await fetchClubBootstrap({
        langCode: practiceLangCode,
        limit: 25,
        isKidsMode: Boolean(isKidsMode),
        kidsDmOnly: Boolean(isKidsMode),
      });
      const currentSelfUid = data.selfUid || "";
      const safeOnline = (data.onlineMembers || []).filter(
        (m) => m.uid === currentSelfUid || Boolean(m.isKidsMode) === Boolean(isKidsMode)
      );
      const safeThreads = (data.dmThreads || []).filter(
        (t) => Boolean(t.isPeerKidsMode) === Boolean(isKidsMode)
      );
      setSelfUid(currentSelfUid);
      setSelfName(data.selfName || userName || "Member");
      setDailyTopic(data.dailyTopic);
      setOnlineMembers(safeOnline);
      setOnlineCount(safeOnline.length || 1);
      if (isKidsMode) {
        setGroupMessages([]);
        setGroupHasMore(false);
        groupHistoryReadyRef.current = false;
      } else {
        recordSeenMessages(data.messages);
        groupHistoryReadyRef.current = true;
        setGroupMessages(data.messages || []);
        setGroupHasMore(Boolean(data.hasMore));
      }
      setDmThreads(safeThreads);
      setBlockedUids(data.blockedUids || []);
      setBlockedPeers(data.blockedPeers || []);

      const nextAvatars: Record<string, string> = {
        ...(data.avatarsByUid || {}),
      };
      if (currentSelfUid && userPhotoDataUrl) {
        nextAvatars[currentSelfUid] = userPhotoDataUrl;
      }
      const nextVersions: Record<string, number> = {};
      for (const m of safeOnline) {
        if (typeof m.avatarVersion === "number" && m.avatarVersion > 0) {
          nextVersions[m.uid] = m.avatarVersion;
        }
      }
      if (!isKidsMode) {
        for (const msg of data.messages || []) {
          if (
            typeof msg.senderAvatarVersion === "number" &&
            msg.senderAvatarVersion > 0
          ) {
            nextVersions[msg.senderUid] = Math.max(
              nextVersions[msg.senderUid] || 0,
              msg.senderAvatarVersion
            );
          }
        }
      }
      avatarVersionsRef.current = nextVersions;
      setAvatarsByUid(nextAvatars);
      forceScrollNextRef.current = true;
    } catch (err) {
      setBootstrapError(
        err instanceof Error ? err.message : "Gagal membuka Superlingo Club."
      );
    } finally {
      setLoadingBootstrap(false);
    }
  }, [isKidsMode, practiceLangCode, recordSeenMessages, userName, userPhotoDataUrl]);

  useEffect(() => {
    void loadBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isKidsMode]);

  useEffect(() => {
    if (!selfUid) return;
    setAvatarsByUid((prev) => {
      if (userPhotoDataUrl) {
        if (prev[selfUid] === userPhotoDataUrl) return prev;
        return { ...prev, [selfUid]: userPhotoDataUrl };
      }
      if (prev[selfUid]) {
        const copy = { ...prev };
        delete copy[selfUid];
        return copy;
      }
      return prev;
    });
  }, [selfUid, userPhotoDataUrl]);

  useEffect(() => {
    if (loadingBootstrap || bootstrapError) return;
    const uidsToFetch = new Set<string>();
    const uidsToClear: string[] = [];

    for (const m of onlineMembers) {
      const ver = m.avatarVersion || 0;
      if (ver === 0 && avatarsByUid[m.uid] && m.uid !== selfUid) {
        uidsToClear.push(m.uid);
        avatarVersionsRef.current[m.uid] = 0;
      } else if (ver > (avatarVersionsRef.current[m.uid] || 0)) {
        uidsToFetch.add(m.uid);
      }
    }

    for (const msg of currentMessages) {
      const ver = msg.senderAvatarVersion || 0;
      if (ver > 0 && ver > (avatarVersionsRef.current[msg.senderUid] || 0)) {
        uidsToFetch.add(msg.senderUid);
      }
    }

    for (const thread of dmThreads) {
      if (
        thread.peerUid &&
        !avatarsByUid[thread.peerUid] &&
        !attemptedThreadAvatarUidsRef.current.has(thread.peerUid)
      ) {
        attemptedThreadAvatarUidsRef.current.add(thread.peerUid);
        uidsToFetch.add(thread.peerUid);
      }
    }

    if (uidsToClear.length > 0) {
      setAvatarsByUid((prev) => {
        const copy = { ...prev };
        let changed = false;
        for (const uid of uidsToClear) {
          if (copy[uid]) {
            delete copy[uid];
            changed = true;
          }
        }
        return changed ? copy : prev;
      });
    }

    if (uidsToFetch.size === 0) return;

    let cancelled = false;
    void fetchClubAvatars(Array.from(uidsToFetch)).then((fetched) => {
      if (cancelled || Object.keys(fetched).length === 0) return;
      setAvatarsByUid((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const [uid, entry] of Object.entries(fetched)) {
          avatarVersionsRef.current[uid] = Math.max(
            avatarVersionsRef.current[uid] || 0,
            entry.version
          );
          if (entry.dataUrl) {
            if (next[uid] !== entry.dataUrl) {
              next[uid] = entry.dataUrl;
              changed = true;
            }
          } else if (next[uid] && uid !== selfUid) {
            delete next[uid];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [
    avatarsByUid,
    bootstrapError,
    currentMessages,
    dmThreads,
    loadingBootstrap,
    onlineMembers,
    selfUid,
  ]);

  // Presence heartbeat every 25s (and when language/tab changes) while mounted & visible
  useEffect(() => {
    if (loadingBootstrap || bootstrapError) return;

    const runHeartbeat = () => {
      if (document.visibilityState !== "visible") return;
      const reqChannel: ClubChannelType = isKidsMode ? "dm" : channelType;
      const reqPeerUid = reqChannel === "dm" ? activeDmPeer?.uid : undefined;
      const afterMs =
        reqChannel === "dm"
          ? lastDmCreatedAtRef.current
          : lastGroupCreatedAtRef.current;
      void sendClubHeartbeat({
        langCode: practiceLangCode,
        channelType: reqChannel,
        peerUid: reqPeerUid,
        afterMs: afterMs > 0 ? afterMs : undefined,
        isKidsMode: Boolean(isKidsMode),
      })
        .then((res) => {
          const safeOnline = (res.onlineMembers || []).filter(
            (m) => m.uid === selfUidRef.current || Boolean(m.isKidsMode) === Boolean(isKidsMode)
          );
          const safeThreads = (res.dmThreads || []).filter(
            (t) => Boolean(t.isPeerKidsMode) === Boolean(isKidsMode)
          );
          setOnlineMembers(safeOnline);
          setOnlineCount(safeOnline.length || 1);
          setDmThreads(safeThreads);
          setBlockedUids(res.blockedUids || []);
          if (res.newMessages && res.newMessages.length > 0) {
            const nonDeleted = res.newMessages.filter(
              (m) => m?.id && !deletedMessageIdsRef.current.has(m.id)
            );
            if (nonDeleted.length > 0) {
              handleIncomingDeltaMessages(nonDeleted, reqChannel, reqPeerUid);
              if (reqChannel === "dm") {
                setDmMessages((prev) =>
                  mergeUniqueMessages(prev, nonDeleted, "append")
                );
              } else if (!isKidsMode) {
                setGroupMessages((prev) =>
                  mergeUniqueMessages(prev, nonDeleted, "append")
                );
              }
            }
          }
        })
        .catch(() => null);
    };

    const hbTimer = window.setInterval(runHeartbeat, HEARTBEAT_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        runHeartbeat();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(hbTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [
    activeDmPeer?.uid,
    bootstrapError,
    channelType,
    handleIncomingDeltaMessages,
    isKidsMode,
    loadingBootstrap,
    practiceLangCode,
  ]);

  // Lightweight delta polling every 5s only while visible & mounted
  useEffect(() => {
    if (loadingBootstrap || bootstrapError) return;
    if ((isKidsMode || channelType === "dm") && !activeDmPeer?.uid) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const reqChannel: ClubChannelType = isKidsMode ? "dm" : channelType;
      const reqPeerUid = reqChannel === "dm" ? activeDmPeer?.uid : undefined;
      const afterMs =
        reqChannel === "dm"
          ? lastDmCreatedAtRef.current
          : lastGroupCreatedAtRef.current;
      void fetchClubMessages({
        channelType: reqChannel,
        peerUid: reqPeerUid,
        afterMs: afterMs > 0 ? afterMs : undefined,
        limit: 25,
        isKidsMode: Boolean(isKidsMode),
      })
        .then((res) => {
          if (res.messages && res.messages.length > 0) {
            const nonDeleted = res.messages.filter(
              (m) => m?.id && !deletedMessageIdsRef.current.has(m.id)
            );
            if (nonDeleted.length > 0) {
              handleIncomingDeltaMessages(nonDeleted, reqChannel, reqPeerUid);
              if (reqChannel === "dm") {
                setDmMessages((prev) =>
                  mergeUniqueMessages(prev, nonDeleted, "append")
                );
              } else if (!isKidsMode) {
                setGroupMessages((prev) =>
                  mergeUniqueMessages(prev, nonDeleted, "append")
                );
              }
            }
          }
        })
        .catch(() => null);
    }, DELTA_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [
    activeDmPeer?.uid,
    bootstrapError,
    channelType,
    handleIncomingDeltaMessages,
    isKidsMode,
    loadingBootstrap,
  ]);

  const activeTranslateTarget = useMemo(() => {
    if (translateTargetLang === "id") return "id";
    if (translateTargetLang === practiceLangCode) return practiceLangCode;
    return "id";
  }, [practiceLangCode, translateTargetLang]);

  const activeTranslateTargetMeta = useMemo(
    () =>
      activeTranslateTarget === "id"
        ? { code: "id", flag: "🇮🇩", tag: "ID", name: "Indonesia" }
        : getLanguageDisplay(activeTranslateTarget),
    [activeTranslateTarget]
  );

  const handleTranslateMessage = async (msg: ClubMessage) => {
    const targetCode = activeTranslateTarget;
    const txKey = `${targetCode}::${msg.id}`;
    if (translatingKeys[txKey]) return;

    if (
      isClubMessageSameLanguage({
        text: msg.content,
        senderLangCode: msg.senderLangCode,
        targetLangCode: targetCode,
        forumOrSelectedLangCode: practiceLangCode,
      })
    ) {
      return;
    }

    const existing = translationsByKey[txKey];
    if (existing && !existing.sameLanguage) {
      setHiddenTranslationKeys((prev) => ({
        ...prev,
        [txKey]: !prev[txKey],
      }));
      return;
    }

    setTranslationErrorsByKey((prev) => {
      if (!prev[txKey]) return prev;
      const copy = { ...prev };
      delete copy[txKey];
      return copy;
    });
    setTranslatingKeys((prev) => ({ ...prev, [txKey]: true }));
    try {
      const res = await translateClubMessage(
        msg.content,
        msg.senderLangCode,
        targetCode
      );
      setTranslationsByKey((prev) => ({ ...prev, [txKey]: res }));
      setHiddenTranslationKeys((prev) => ({ ...prev, [txKey]: false }));
    } catch (err) {
      setTranslationErrorsByKey((prev) => ({
        ...prev,
        [txKey]:
          err instanceof Error && err.message
            ? err.message
            : "Gagal menerjemahkan pesan.",
      }));
    } finally {
      setTranslatingKeys((prev) => {
        const copy = { ...prev };
        delete copy[txKey];
        return copy;
      });
    }
  };

  const handleOpenDmWithPeer = useCallback(
    async (peer: { uid: string; name: string; langCode: string }) => {
      if (!peer.uid || peer.uid === selfUid) return;
      if (blockedSet.has(peer.uid)) {
        setComposerFeedback({
          tone: "error",
          text: "Buka blokir pengguna terlebih dahulu untuk memulai chat privat.",
        });
        return;
      }
      setMembersModalOpen(false);
      setActivePeerMenu(null);
      setChannelType("dm");
      setActiveDmPeer(peer);
      setDmMessages([]);
      setDmHasMore(false);
      setLoadingDmRoom(true);
      dmReadyPeerUidRef.current = null;
      forceScrollNextRef.current = true;
      try {
        const res = await fetchClubMessages({
          channelType: "dm",
          peerUid: peer.uid,
          limit: 25,
          isKidsMode: Boolean(isKidsMode),
        });
        recordSeenMessages(res.messages);
        dmReadyPeerUidRef.current = peer.uid;
        setDmMessages(res.messages || []);
        setDmHasMore(Boolean(res.hasMore));
      } catch (err) {
        setComposerFeedback({
          tone: "error",
          text:
            err instanceof Error ? err.message : "Gagal membuka chat privat.",
        });
      } finally {
        setLoadingDmRoom(false);
      }
    },
    [blockedSet, isKidsMode, recordSeenMessages, selfUid]
  );

  useEffect(() => {
    if (!isPushSupportedInBrowser()) return;
    let active = true;
    const perm = getBrowserNotificationPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      void syncExistingPushSubscriptionSilently();
    }
    void fetchUserNotificationStatus().then((status) => {
      if (active && status) {
        setNotifSubscribed(Boolean(status.subscribed));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleEnableClubNotifications = async () => {
    if (notifBusy) return;
    setNotifBusy(true);
    setNotifBannerMessage(null);
    try {
      const res = await enableUserPushNotifications({ requestPermission: true });
      setNotifPermission(res.permission);
      setNotifSubscribed(Boolean(res.subscribedOnServer));
      setNotifBannerMessage(res.message);
      if (res.ok && res.subscribedOnServer) {
        window.setTimeout(() => setNotifBannerDismissed(true), 2500);
      }
    } finally {
      setNotifBusy(false);
    }
  };

  useEffect(() => {
    if (!initialDeepLink || loadingBootstrap || bootstrapError || !selfUid) {
      return;
    }
    if (lastConsumedDeepLinkNonceRef.current === initialDeepLink.nonce) {
      return;
    }
    lastConsumedDeepLinkNonceRef.current = initialDeepLink.nonce;

    if (initialDeepLink.channelType === "dm" && initialDeepLink.peerUid) {
      void handleOpenDmWithPeer({
        uid: initialDeepLink.peerUid,
        name: initialDeepLink.peerName || "Member",
        langCode: initialDeepLink.peerLangCode || "en",
      });
    } else if (isKidsMode) {
      setActiveDmPeer(null);
      setChannelType("dm");
    } else {
      setActiveDmPeer(null);
      setChannelType("group");
    }
    onDeepLinkConsumed?.();
  }, [
    bootstrapError,
    handleOpenDmWithPeer,
    initialDeepLink,
    isKidsMode,
    loadingBootstrap,
    onDeepLinkConsumed,
    selfUid,
  ]);

  const handleLoadOlderMessages = async () => {
    const oldest = currentMessages[0];
    if (!oldest || loadingOlder) return;
    const feedEl = feedRef.current;
    const prevScrollHeight = feedEl?.scrollHeight || 0;
    const prevScrollTop = feedEl?.scrollTop || 0;
    setLoadingOlder(true);
    try {
      const effectiveChannel: ClubChannelType = isKidsMode ? "dm" : channelType;
      const res = await fetchClubMessages({
        channelType: effectiveChannel,
        peerUid: effectiveChannel === "dm" ? activeDmPeer?.uid : undefined,
        beforeMs: oldest.createdAtMs,
        limit: 25,
        isKidsMode: Boolean(isKidsMode),
      });
      recordSeenMessages(res.messages);
      if (effectiveChannel === "dm") {
        setDmMessages((prev) => mergeUniqueMessages(prev, res.messages, "prepend"));
        setDmHasMore(Boolean(res.hasMore));
      } else {
        setGroupMessages((prev) =>
          mergeUniqueMessages(prev, res.messages, "prepend")
        );
        setGroupHasMore(Boolean(res.hasMore));
      }
      window.requestAnimationFrame(() => {
        if (feedRef.current) {
          const newScrollHeight = feedRef.current.scrollHeight;
          feedRef.current.scrollTop =
            prevScrollTop + (newScrollHeight - prevScrollHeight);
        }
      });
    } catch (err) {
      setComposerFeedback({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Gagal memuat pesan sebelumnya.",
      });
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleInsertMention = (displayName: string) => {
    const handle = `@${formatMentionHandle(displayName)} `;
    setActivePeerMenu(null);
    setMembersModalOpen(false);
    setInputText((prev) => {
      if (prev.includes(handle.trim())) return prev;
      const base = prev ? `${prev.replace(/\s+$/, "")} ` : "";
      return `${base}${handle}`.slice(0, 500);
    });
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const executeActualSend = async (rawText: string) => {
    const cleanText = rawText.trim();
    if (!cleanText || sending) return;
    if (channelType === "dm" && !activeDmPeer?.uid) return;

    setSending(true);
    setComposerFeedback(null);
    setSentenceSuggestion(null);
    setPendingSubmitText(null);
    forceScrollNextRef.current = true;

    try {
      const effectiveChannel: ClubChannelType = isKidsMode ? "dm" : channelType;
      const created = await sendClubMessage({
        channelType: effectiveChannel,
        recipientUid: effectiveChannel === "dm" ? activeDmPeer?.uid : undefined,
        recipientName: effectiveChannel === "dm" ? activeDmPeer?.name : undefined,
        langCode: practiceLangCode,
        content: cleanText,
        isKidsMode: Boolean(isKidsMode),
      });
      recordSeenMessages([created]);
      if (effectiveChannel === "dm") {
        setDmMessages((prev) => mergeUniqueMessages(prev, [created], "append"));
      } else {
        setGroupMessages((prev) => mergeUniqueMessages(prev, [created], "append"));
      }
      setInputText("");
      setKeyboardOpen(false);
      scrollFeedToBottom("smooth");
    } catch (err) {
      setComposerFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim pesan.",
      });
    } finally {
      setSending(false);
    }
  };

  const handleManualCheckSentence = async () => {
    const cleanText = inputText.trim();
    if (!cleanText || checkingSentence || sending) return;
    setCheckingSentence(true);
    setComposerFeedback(null);
    try {
      const check = await checkClubSentence(cleanText, practiceLangCode);
      if (check.hasIssue) {
        setSentenceSuggestion(check);
        setPendingSubmitText(cleanText);
      } else {
        setSentenceSuggestion(null);
        setPendingSubmitText(null);
        setApprovedTexts((prev) => ({
          ...prev,
          [`${practiceLangCode}::${cleanText}`]: true,
        }));
        setComposerFeedback({
          tone: "success",
          text: "Kalimatmu sudah natural dan siap dikirim!",
        });
      }
    } catch (err) {
      setComposerFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memeriksa kalimat.",
      });
    } finally {
      setCheckingSentence(false);
    }
  };

  const handleSubmitMessage = async () => {
    const cleanText = inputText.trim();
    if (!cleanText || sending || checkingSentence) return;
    if (channelType === "dm" && !activeDmPeer?.uid) return;

    const approvalKey = `${practiceLangCode}::${cleanText}`;
    if (approvedTexts[approvalKey]) {
      await executeActualSend(cleanText);
      return;
    }

    setCheckingSentence(true);
    setComposerFeedback(null);
    try {
      const check = await checkClubSentence(cleanText, practiceLangCode);
      if (check.hasIssue && !check.skippedShort) {
        setSentenceSuggestion(check);
        setPendingSubmitText(cleanText);
        return;
      }
      setApprovedTexts((prev) => ({ ...prev, [approvalKey]: true }));
      await executeActualSend(cleanText);
    } catch {
      // Non-blocking: if check endpoint fails transiently, still send original message
      await executeActualSend(cleanText);
    } finally {
      setCheckingSentence(false);
    }
  };

  const handleApplyCorrection = () => {
    if (!sentenceSuggestion?.correctedText) return;
    const corrected = sentenceSuggestion.correctedText.trim();
    setInputText(corrected);
    setApprovedTexts((prev) => ({
      ...prev,
      [`${practiceLangCode}::${corrected}`]: true,
    }));
    setSentenceSuggestion(null);
    setPendingSubmitText(null);
    setComposerFeedback({
      tone: "info",
      text: "Koreksi diterapkan — tap Kirim untuk mengirim pesan.",
    });
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleSendOriginalAnyway = async () => {
    const original = (pendingSubmitText || inputText).trim();
    if (!original) return;
    setApprovedTexts((prev) => ({
      ...prev,
      [`${practiceLangCode}::${original}`]: true,
    }));
    await executeActualSend(original);
  };

  const handleConfirmBlock = async () => {
    if (!blockTarget || moderatingBusy) return;
    setModeratingBusy(true);
    try {
      const res = await moderateClubUser({
        action: "block",
        targetUid: blockTarget.uid,
        targetName: blockTarget.name,
      });
      setBlockedUids(res.blockedUids);
      setBlockedPeers(res.blockedPeers);
      setDmThreads((prev) => prev.filter((t) => t.peerUid !== blockTarget.uid));
      if (activeDmPeer?.uid === blockTarget.uid) {
        setActiveDmPeer(null);
        setDmMessages([]);
      }
      setComposerFeedback({
        tone: "info",
        text: `${blockTarget.name} berhasil diblokir. Pesan & chat privat disembunyikan.`,
      });
      setBlockTarget(null);
      setActivePeerMenu(null);
    } catch (err) {
      setComposerFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memblokir member.",
      });
    } finally {
      setModeratingBusy(false);
    }
  };

  const handleUnblockPeer = async (peer: ClubBlockedPeer) => {
    if (moderatingBusy) return;
    setModeratingBusy(true);
    try {
      const res = await moderateClubUser({
        action: "unblock",
        targetUid: peer.uid,
        targetName: peer.name,
      });
      setBlockedUids(res.blockedUids);
      setBlockedPeers(res.blockedPeers);
      setComposerFeedback({
        tone: "success",
        text: `Blokir untuk ${peer.name} telah dibuka.`,
      });
    } catch (err) {
      setComposerFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal membuka blokir.",
      });
    } finally {
      setModeratingBusy(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget || moderatingBusy) return;
    setModeratingBusy(true);
    try {
      const reasonLabel =
        REPORT_REASONS.find((r) => r.id === reportReason)?.label || reportReason;
      await moderateClubUser({
        action: "report",
        targetUid: reportTarget.uid,
        targetName: reportTarget.name,
        messageId: reportTarget.messageId,
        reason: reasonLabel,
      });
      setComposerFeedback({
        tone: "success",
        text: `Laporan terhadap ${reportTarget.name} telah dicatat untuk ditinjau.`,
      });
      setReportTarget(null);
      setActivePeerMenu(null);
    } catch (err) {
      setComposerFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim laporan.",
      });
    } finally {
      setModeratingBusy(false);
    }
  };

  const handleConfirmDeleteMessage = async () => {
    if (!deleteMessageTarget || deletingMessageId) return;
    const target = deleteMessageTarget;
    setDeletingMessageId(target.id);
    try {
      await deleteClubMessage({
        messageId: target.id,
        channelType: target.channelType,
      });
      deletedMessageIdsRef.current.add(target.id);
      if (target.channelType === "dm") {
        setDmMessages((prev) => prev.filter((m) => m.id !== target.id));
      } else {
        setGroupMessages((prev) => prev.filter((m) => m.id !== target.id));
      }
      setDeleteMessageTarget(null);
      setComposerFeedback({
        tone: "info",
        text: "Pesan Anda telah dihapus.",
      });
    } catch (err) {
      setDeleteMessageTarget(null);
      setComposerFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus pesan.",
      });
    } finally {
      setDeletingMessageId(null);
    }
  };

  const handleVirtualInsert = (key: string) => {
    const el = inputRef.current;
    const { nextText, nextCursorPos } = applyVirtualKeyInsertion({
      currentText: inputText,
      key,
      isHangulComposer: virtualKeyboard?.isHangulComposer,
      selectionStart: el?.selectionStart,
      selectionEnd: el?.selectionEnd,
    });
    if (nextText.length <= 500) {
      setInputText(nextText);
      setSentenceSuggestion(null);
      window.requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          if (!virtualKeyboard?.isHangulComposer) {
            inputRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
          }
        }
      });
    }
  };

  const handleVirtualBackspace = () => {
    const el = inputRef.current;
    const { nextText, nextCursorPos } = applyVirtualBackspace({
      currentText: inputText,
      isHangulComposer: virtualKeyboard?.isHangulComposer,
      selectionStart: el?.selectionStart,
      selectionEnd: el?.selectionEnd,
    });
    setInputText(nextText);
    setSentenceSuggestion(null);
    window.requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        if (!virtualKeyboard?.isHangulComposer) {
          inputRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
        }
      }
    });
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmitMessage();
    }
  };

  const renderMessageContent = (content: string, isSelf: boolean) => {
    const parts = content.split(/(@[A-Za-z0-9_À-ž.-]{2,32})/g);
    return parts.map((part, idx) => {
      if (/^@[A-Za-z0-9_À-ž.-]{2,32}$/.test(part)) {
        return (
          <button
            key={`${part}-${idx}`}
            type="button"
            onClick={() => handleInsertMention(part.slice(1))}
            className={`font-extrabold underline decoration-dotted cursor-pointer mx-0.5 ${
              isSelf
                ? "text-sky-100 hover:text-white"
                : "text-sky-700 hover:text-sky-900"
            }`}
          >
            {part}
          </button>
        );
      }
      return <Fragment key={idx}>{part}</Fragment>;
    });
  };

  const showComposer = channelType === "group" || Boolean(activeDmPeer);

  return (
    <section className="w-full min-w-0 max-w-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 flex flex-col h-[calc(100dvh-9rem)] sm:h-[calc(100dvh-10.5rem)] lg:h-[calc(100dvh-7.5rem)] min-h-[480px] lg:max-h-[820px] overflow-hidden">
      {/* Compact Sticky Header */}
      <div className="shrink-0 px-2.5 py-2 sm:px-4 sm:py-3 border-b border-slate-100 bg-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Dashboard"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight truncate">
                SUPERLINGO CLUB
              </h1>
              {isKidsMode && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-extrabold shrink-0">
                  FOR KIDS
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">
                <Crown className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
                <span>PREMIUM</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {isKidsMode
                ? `Chat Privat 1-on-1 · Khusus Mode For Kids · ${selfName}`
                : `Komunitas praktik bahasa aktif · ${selfName}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (practiceLangCode === "id") {
                setTranslateTargetLang("id");
                return;
              }
              setTranslateTargetLang((prev) =>
                prev === "id" ? practiceLangCode : "id"
              );
            }}
            title={`Target terjemahan tombol Terjemahkan: ${activeTranslateTargetMeta.name}`}
            className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              Terjemah: {activeTranslateTargetMeta.flag} {activeTranslateTargetMeta.tag}
            </span>
            <span className="sm:hidden">
              {activeTranslateTargetMeta.flag} {activeTranslateTargetMeta.tag}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMembersModalTab("online");
              setMembersModalOpen(true);
            }}
            className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">{onlineCount} Online</span>
          </button>
        </div>
      </div>

      {/* Channel Switcher (Room Rame-Rame hidden completely in For Kids mode) */}
      {isKidsMode ? (
        <div className="shrink-0 px-2.5 sm:px-4 py-2 bg-amber-50/90 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-900">
            <MessageCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Chat Privat 1-on-1 · Khusus Mode For Kids</span>
          </div>
          <span className="text-[11px] font-semibold text-amber-800">
            Room komunitas (Rame-Rame) dinonaktifkan dalam mode For Kids
          </span>
        </div>
      ) : (
        <div className="shrink-0 px-2.5 sm:px-4 py-1.5 bg-slate-50/80 border-b border-slate-100 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setChannelType("group")}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              channelType === "group"
                ? "bg-sky-500 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900"
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Room Rame-Rame</span>
          </button>

          <button
            type="button"
            onClick={() => setChannelType("dm")}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              channelType === "dm"
                ? "bg-sky-500 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900"
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Chat Privat (1-on-1)</span>
            {dmThreads.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                  channelType === "dm"
                    ? "bg-white/25 text-white"
                    : "bg-sky-100 text-sky-700"
                }`}
              >
                {dmThreads.length}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Compact Push Notification Prompt (Visible if supported and not yet active/dismissed) */}
      {isPushSupportedInBrowser() &&
        !notifBannerDismissed &&
        !(notifPermission === "granted" && notifSubscribed && !notifBannerMessage) && (
          <div className="shrink-0 px-2.5 sm:px-4 py-2 bg-emerald-50/80 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {notifPermission === "denied" ? (
                <BellOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              ) : (
                <Bell className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              )}
              <p className="text-[11px] font-semibold text-slate-700 truncate">
                {notifBannerMessage ||
                  (notifPermission === "denied"
                    ? "Izin notifikasi diblokir browser — buka pengaturan situs untuk menyalakan."
                    : "Nyalakan notifikasi agar tidak ketinggalan chat baru di Club.")}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {notifPermission !== "denied" && (
                <button
                  type="button"
                  disabled={notifBusy}
                  onClick={() => void handleEnableClubNotifications()}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {notifBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>Aktifkan Notifikasi</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotifBannerDismissed(true)}
                aria-label="Tutup banner notifikasi"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/80 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      {/* Main Content Body */}
      {loadingBootstrap ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
          <p className="text-sm font-bold text-slate-700">
            Menghubungkan ke ruang Superlingo Club...
          </p>
        </div>
      ) : bootstrapError ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="max-w-sm space-y-1">
            <h2 className="text-base font-extrabold text-slate-900">
              Tidak Dapat Membuka Club
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">{bootstrapError}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadBootstrap()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Kembali
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Collapsible Daily Topic Banner (Group Chat) */}
          {!isKidsMode && channelType === "group" && dailyTopic && (
            <div className="shrink-0 px-2.5 sm:px-4 py-2 bg-sky-50/70 border-b border-sky-100">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTopicCollapsed((v) => !v)}
                  className="flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="text-[11px] sm:text-xs font-extrabold text-sky-900 truncate">
                    Topik Hari Ini: {dailyTopic.titleId}
                  </span>
                  {topicCollapsed ? (
                    <ChevronDown className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputText(dailyTopic.sampleTarget);
                    window.requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 hover:bg-sky-100 text-[11px] font-bold text-sky-700 shrink-0 cursor-pointer"
                >
                  Balas Topik
                </button>
              </div>
              {!topicCollapsed && (
                <p className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                  {dailyTopic.promptId}
                </p>
              )}
            </div>
          )}

          {/* DM Sub-header when active DM room open */}
          {channelType === "dm" && activeDmPeer && (
            <div className="shrink-0 px-2.5 sm:px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDmPeer(null);
                    setDmMessages([]);
                  }}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Semua Chat</span>
                </button>
                <ProtectedProfileAvatar
                  photoDataUrl={avatarsByUid[activeDmPeer.uid]}
                  displayName={activeDmPeer.name}
                  sizePx={34}
                  roundedClassName="rounded-xl"
                  fallbackClassName="bg-sky-100 text-sky-700"
                  showOnlineDot
                  isOnline={onlineUidSet.has(activeDmPeer.uid)}
                  onClick={() =>
                    openAvatarViewer({
                      uid: activeDmPeer.uid,
                      name: activeDmPeer.name,
                      langCode: activeDmPeer.langCode,
                    })
                  }
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                      {activeDmPeer.name}
                    </span>
                    <span className="text-xs">
                      {getLanguageDisplay(activeDmPeer.langCode).flag}
                    </span>
                    {onlineUidSet.has(activeDmPeer.uid) && (
                      <span className="text-[10px] font-bold text-emerald-700 shrink-0">
                        · Online
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">
                    Jaga kesopanan saat praktik privat · Tanpa spam/promosi
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      uid: activeDmPeer.uid,
                      name: activeDmPeer.name,
                    })
                  }
                  title="Laporkan"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-xs font-bold text-slate-600 hover:text-amber-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Laporkan</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBlockTarget({
                      uid: activeDmPeer.uid,
                      name: activeDmPeer.name,
                    })
                  }
                  title="Blokir"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-xs font-bold text-slate-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Blokir</span>
                </button>
              </div>
            </div>
          )}

          {/* DM Thread Directory OR Active Message Feed */}
          {channelType === "dm" && !activeDmPeer ? (
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-4">
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-sky-900">
                    {isKidsMode
                      ? "Chat Privat 1-on-1 Khusus Mode For Kids"
                      : "Chat Privat 1-on-1 Sesama Member Premium"}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {isKidsMode
                      ? "Hanya sesama pengguna mode For Kids yang terlihat di daftar ini. Tetap gunakan bahasa yang sopan & ramah anak."
                      : "Gunakan chat privat untuk saling berkenalan & berlatih bahasa dengan sopan. Dilarang spam atau promosi."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMembersModalTab("online");
                    setMembersModalOpen(true);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  Pilih Member Online ({onlineCount})
                </button>
              </div>

              {dmThreads.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 text-center space-y-2.5">
                  <MessageCircle className="w-8 h-8 text-sky-500 mx-auto" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Belum Ada Percakapan Privat
                  </h2>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                    {isKidsMode ? (
                      <>
                        Buka daftar <strong>{onlineCount} Online</strong> untuk memulai chat privat 1-on-1 sesama pengguna mode For Kids.
                      </>
                    ) : (
                      <>
                        Tap nama member di <strong>Room Rame-Rame</strong> atau buka daftar <strong>{onlineCount} Online</strong> untuk memulai latihan privat 1-on-1.
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
                  {dmThreads.map((thread) => {
                    const langInfo = getLanguageDisplay(thread.peerLangCode);
                    return (
                      <button
                        key={thread.roomId}
                        type="button"
                        onClick={() =>
                          void handleOpenDmWithPeer({
                            uid: thread.peerUid,
                            name: thread.peerName,
                            langCode: thread.peerLangCode,
                          })
                        }
                        className="w-full p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ProtectedProfileAvatar
                            photoDataUrl={avatarsByUid[thread.peerUid]}
                            displayName={thread.peerName}
                            sizePx={40}
                            roundedClassName="rounded-xl"
                            fallbackClassName="bg-sky-100 text-sky-700"
                            showOnlineDot
                            isOnline={thread.isPeerOnline}
                            onlineDotClassName="w-3 h-3 -bottom-0.5 -right-0.5 border-2 border-white"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-extrabold text-slate-900 truncate">
                                {thread.peerName}
                              </span>
                              <span className="text-xs shrink-0">
                                {langInfo.flag}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {thread.lastMessage}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          {formatTimeClock(thread.lastMessageAtMs)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="relative flex-1 min-h-0 flex flex-col">
              <div
                ref={feedRef}
                onScroll={handleFeedScroll}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 py-3 sm:px-4 sm:py-4 space-y-3"
              >
                {currentHasMore && (
                  <div className="flex justify-center pb-1">
                    <button
                      type="button"
                      disabled={loadingOlder}
                      onClick={() => void handleLoadOlderMessages()}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {loadingOlder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Muat pesan sebelumnya</span>
                    </button>
                  </div>
                )}

                {loadingDmRoom ? (
                  <div className="py-12 text-center space-y-2">
                    <Loader2 className="w-6 h-6 text-sky-500 animate-spin mx-auto" />
                    <p className="text-xs font-semibold text-slate-500">
                      Membuka percakapan privat...
                    </p>
                  </div>
                ) : currentMessages.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2">
                    <p className="text-sm font-extrabold text-slate-800">
                      {channelType === "dm"
                        ? `Mulai sapa ${activeDmPeer?.name || "member"} sekarang!`
                        : "Belum ada pesan di ruang ini."}
                    </p>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                      Tulis kalimat sapaan dalam bahasa yang sedang kamu pelajari — AI siap membantu cek tata bahasa sebelum terkirim.
                    </p>
                  </div>
                ) : (
                  currentMessages.map((msg) => {
                    const isSelf = msg.senderUid === selfUid;
                    const isAdminSender =
                      channelType === "group" &&
                      isClubAdminMessage(
                        msg,
                        isSelf,
                        userEmail,
                        onlineMemberByUid.get(msg.senderUid)
                      );
                    const langMeta = getLanguageDisplay(msg.senderLangCode);
                    const txKey = `${activeTranslateTarget}::${msg.id}`;
                    const translation = translationsByKey[txKey];
                    const isTranslating = Boolean(translatingKeys[txKey]);
                    const translationError = translationErrorsByKey[txKey];
                    const isSameLanguage =
                      Boolean(translation?.sameLanguage) ||
                      isClubMessageSameLanguage({
                        text: msg.content,
                        senderLangCode: msg.senderLangCode,
                        targetLangCode: activeTranslateTarget,
                        forumOrSelectedLangCode: practiceLangCode,
                      });
                    const showTranslationBox =
                      Boolean(translation) &&
                      !translation?.sameLanguage &&
                      Boolean(translation?.translatedText) &&
                      !hiddenTranslationKeys[txKey];

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isSelf ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-3 py-2.5 sm:px-3.5 sm:py-2.5 text-sm ${
                            isSelf
                              ? "bg-sky-500 text-white rounded-tr-sm"
                              : "bg-slate-50 border border-slate-200 text-slate-900 rounded-tl-sm"
                          }`}
                        >
                          {/* Sender Metadata Row */}
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            {!isSelf ? (
                              <div className="inline-flex items-center gap-1.5 min-w-0">
                                {isAdminSender ? (
                                  <span className="relative inline-flex items-center justify-center w-[26px] h-[26px] rounded-lg bg-white border border-sky-200 shrink-0 select-none">
                                    <img
                                      src="/superlingo-logo.png"
                                      alt="Admin Superlingo"
                                      onContextMenu={(e) => e.preventDefault()}
                                      onDragStart={(e) => e.preventDefault()}
                                      className="w-full h-full object-contain rounded-lg p-[1px]"
                                    />
                                    {onlineUidSet.has(msg.senderUid) && (
                                      <span
                                        aria-label="Online"
                                        className="absolute rounded-full bg-emerald-500 w-2 h-2 -bottom-0.5 -right-0.5 border border-white"
                                      />
                                    )}
                                  </span>
                                ) : (
                                  <ProtectedProfileAvatar
                                    photoDataUrl={avatarsByUid[msg.senderUid]}
                                    displayName={msg.senderName}
                                    sizePx={26}
                                    roundedClassName="rounded-lg"
                                    fallbackClassName="bg-sky-100 text-sky-700"
                                    textSizeClassName="text-[10px]"
                                    showOnlineDot
                                    isOnline={onlineUidSet.has(msg.senderUid)}
                                    onlineDotClassName="w-2 h-2 -bottom-0.5 -right-0.5 border border-white"
                                    onClick={() =>
                                      openAvatarViewer({
                                        uid: msg.senderUid,
                                        name: msg.senderName,
                                        langCode: msg.senderLangCode,
                                      })
                                    }
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActivePeerMenu({
                                      uid: msg.senderUid,
                                      name: msg.senderName,
                                      langCode: msg.senderLangCode,
                                      messageId: msg.id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 font-extrabold text-xs text-slate-900 hover:text-sky-700 cursor-pointer truncate"
                                >
                                  <span className="underline decoration-slate-300 underline-offset-2 truncate">
                                    {msg.senderName}
                                  </span>
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                {isAdminSender ? (
                                  <span className="relative inline-flex items-center justify-center w-[24px] h-[24px] rounded-lg bg-white border border-white/70 shrink-0 select-none">
                                    <img
                                      src="/superlingo-logo.png"
                                      alt="Admin Superlingo"
                                      onContextMenu={(e) => e.preventDefault()}
                                      onDragStart={(e) => e.preventDefault()}
                                      className="w-full h-full object-contain rounded-lg p-[1px]"
                                    />
                                    <span
                                      aria-label="Online"
                                      className="absolute rounded-full bg-emerald-500 w-2 h-2 -bottom-0.5 -right-0.5 border border-sky-500"
                                    />
                                  </span>
                                ) : (
                                  <ProtectedProfileAvatar
                                    photoDataUrl={
                                      avatarsByUid[selfUid] || userPhotoDataUrl
                                    }
                                    displayName={selfName}
                                    sizePx={24}
                                    roundedClassName="rounded-lg"
                                    fallbackClassName="bg-white/25 text-white"
                                    textSizeClassName="text-[10px]"
                                    showOnlineDot
                                    isOnline={true}
                                    onlineDotClassName="w-2 h-2 -bottom-0.5 -right-0.5 border border-sky-500"
                                    onClick={() =>
                                      openAvatarViewer({
                                        uid: selfUid,
                                        name: selfName,
                                        langCode: practiceLangCode,
                                        isOnline: true,
                                      })
                                    }
                                  />
                                )}
                                <span className="text-xs font-extrabold text-sky-50">
                                  Anda
                                </span>
                              </div>
                            )}

                            {isAdminSender && (
                              <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide shrink-0 ${
                                  isSelf
                                    ? "bg-amber-300 text-slate-950"
                                    : "bg-amber-100 text-amber-900 border border-amber-300"
                                }`}
                              >
                                ADMIN
                              </span>
                            )}

                            <span
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                isSelf
                                  ? "bg-white/20 text-white"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              Premium
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                isSelf
                                  ? "bg-white/15 text-sky-50"
                                  : "bg-white border border-slate-200 text-slate-700"
                              }`}
                            >
                              <span>{langMeta.flag}</span>
                              <span>{langMeta.tag}</span>
                            </span>

                            <span
                              className={`text-[10px] tabular-nums ml-auto ${
                                isSelf ? "text-sky-100" : "text-slate-400"
                              }`}
                            >
                              {formatTimeClock(msg.createdAtMs)}
                            </span>
                            {isSelf && channelType === "group" && (
                              <button
                                type="button"
                                disabled={deletingMessageId === msg.id}
                                onClick={() =>
                                  setDeleteMessageTarget({
                                    id: msg.id,
                                    channelType: msg.channelType,
                                    preview: msg.content,
                                  })
                                }
                                title="Hapus pesan Anda"
                                aria-label="Hapus pesan Anda"
                                className="p-1 rounded-lg text-sky-100 hover:text-white hover:bg-white/20 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                              >
                                {deletingMessageId === msg.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Plain-Text Safe Content with @Mention Highlight */}
                          <p className="font-medium whitespace-pre-wrap break-words leading-relaxed">
                            {renderMessageContent(msg.content, isSelf)}
                          </p>

                          {/* Inline Cross-Language Translation */}
                          {showTranslationBox && (
                            <div
                              className={`mt-1.5 pt-1.5 border-t text-xs leading-relaxed ${
                                isSelf
                                  ? "border-white/20 text-sky-50"
                                  : "border-slate-200 text-slate-600"
                              }`}
                            >
                              <span className="font-bold">Terjemahan: </span>
                              <span>{translation.translatedText}</span>
                            </div>
                          )}

                          {/* Translation Error + Non-Hanging Retry UI */}
                          {!isSameLanguage && translationError && !isTranslating && (
                            <div
                              className={`mt-1.5 pt-1.5 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                                isSelf
                                  ? "border-white/20 text-amber-100"
                                  : "border-rose-200 text-rose-700"
                              }`}
                            >
                              <span className="font-medium leading-snug">
                                {translationError}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleTranslateMessage(msg)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-extrabold cursor-pointer shrink-0 ${
                                  isSelf
                                    ? "bg-white/20 hover:bg-white/30 text-white"
                                    : "bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800"
                                }`}
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Coba Lagi</span>
                              </button>
                            </div>
                          )}

                          {/* On-Demand Translation Button (Skipped when same language) */}
                          {!isSameLanguage && !translationError && (
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                disabled={isTranslating}
                                onClick={() => void handleTranslateMessage(msg)}
                                className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer disabled:opacity-80 ${
                                  isSelf
                                    ? "text-sky-100 hover:text-white"
                                    : "text-sky-700 hover:text-sky-900"
                                }`}
                              >
                                {isTranslating ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Languages className="w-3 h-3" />
                                )}
                                <span>
                                  {isTranslating
                                    ? "Menerjemahkan..."
                                    : showTranslationBox
                                      ? "Sembunyikan terjemahan"
                                      : "Terjemahkan"}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {showScrollToBottom && currentMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => scrollFeedToBottom("smooth")}
                  className="absolute bottom-3 right-3 z-10 min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Ke pesan terbaru</span>
                </button>
              )}
            </div>
          )}

          {/* Composer Area */}
          {showComposer && (
            <div className="shrink-0 border-t border-slate-200 bg-white">
              {/* Language Switcher & Quick Starter Phrases */}
              <div className="px-2.5 sm:px-4 pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/50">
                <label className="sr-only" htmlFor="club-practice-lang">
                  Pilih bahasa praktik
                </label>
                <select
                  id="club-practice-lang"
                  value={practiceLangCode}
                  onChange={(e) => {
                    setPracticeLangCode(e.target.value);
                    setSentenceSuggestion(null);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 shrink-0 cursor-pointer focus:border-sky-500 focus:outline-none"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.flag} {lang.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setInputText(practiceLang.greeting);
                    window.requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-200 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {practiceLang.greeting}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setInputText("Halo semua! Ayo praktik bareng hari ini!");
                    window.requestAnimationFrame(() => inputRef.current?.focus());
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-200 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sapa Member
                </button>
              </div>

              {/* Feedback Toast / Error Banner */}
              {composerFeedback && (
                <div
                  className={`mx-2.5 sm:mx-4 mt-2 px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                    composerFeedback.tone === "error"
                      ? "bg-rose-50 border-rose-200 text-rose-800"
                      : composerFeedback.tone === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-sky-50 border-sky-200 text-sky-800"
                  }`}
                >
                  <span>{composerFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setComposerFeedback(null)}
                    aria-label="Tutup pemberitahuan"
                    className="p-1 rounded-lg hover:bg-black/5 shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Non-Blocking Grammar / Word Check Suggestion Card */}
              {sentenceSuggestion && sentenceSuggestion.hasIssue && (
                <div className="mx-2.5 sm:mx-4 mt-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <p className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wide inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Saran Perbaikan Kalimat ({practiceLang.name})</span>
                      </p>
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 break-words">
                        {sentenceSuggestion.correctedText}
                      </p>
                      {sentenceSuggestion.explanationId && (
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {sentenceSuggestion.explanationId}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSentenceSuggestion(null);
                        setPendingSubmitText(null);
                      }}
                      aria-label="Tutup saran"
                      className="p-1 rounded-lg text-amber-700 hover:bg-amber-100 shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleApplyCorrection}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Terapkan Koreksi</span>
                    </button>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSendOriginalAnyway()}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer"
                    >
                      Kirim Teks Asli
                    </button>
                  </div>
                </div>
              )}

              {/* Message Input & Action Buttons */}
              <div className="px-2.5 sm:px-4 py-2 flex items-end gap-1.5 sm:gap-2">
                <div className="flex-1 min-w-0 relative">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    maxLength={500}
                    dir={virtualKeyboard?.dir || "ltr"}
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (sentenceSuggestion) {
                        setSentenceSuggestion(null);
                        setPendingSubmitText(null);
                      }
                    }}
                    onKeyDown={handleComposerKeyDown}
                    placeholder={
                      channelType === "dm" && activeDmPeer
                        ? `Tulis pesan untuk ${activeDmPeer.name} (${practiceLang.name})...`
                        : `Tulis pesan dalam ${practiceLang.name} atau pakai @Mention...`
                    }
                    className="w-full min-h-[44px] max-h-28 px-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 focus:outline-none text-sm text-slate-900 resize-none leading-snug"
                  />
                  {inputText.length >= 350 && (
                    <span className="absolute right-2.5 bottom-1.5 text-[10px] font-bold text-slate-400 tabular-nums">
                      {inputText.length}/500
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!inputText.trim() || checkingSentence || sending}
                  onClick={() => void handleManualCheckSentence()}
                  title="Cek tata bahasa & kealamian kalimat"
                  className="min-h-[44px] px-2.5 sm:px-3 py-2 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {checkingSentence ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Cek Kalimat</span>
                </button>

                <button
                  type="button"
                  disabled={!inputText.trim() || sending || checkingSentence}
                  onClick={() => void handleSubmitMessage()}
                  aria-label="Kirim pesan"
                  className="min-h-[44px] min-w-[44px] px-3 sm:px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </div>

              {/* Reusable Collapsible Virtual Keyboard */}
              {virtualKeyboard && (
                <TutorVirtualKeyboard
                  languageName={practiceLang.name}
                  config={virtualKeyboard}
                  isOpen={keyboardOpen}
                  disabled={sending}
                  onToggleOpen={() => setKeyboardOpen((v) => !v)}
                  onInsertKey={handleVirtualInsert}
                  onInsertSpace={() => handleVirtualInsert(" ")}
                  onBackspace={handleVirtualBackspace}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* Peer Action Popover / Bottom Sheet */}
      {activePeerMenu && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-3"
          onClick={() => setActivePeerMenu(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-4 space-y-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <ProtectedProfileAvatar
                  photoDataUrl={avatarsByUid[activePeerMenu.uid]}
                  displayName={activePeerMenu.name}
                  sizePx={42}
                  roundedClassName="rounded-xl"
                  fallbackClassName="bg-sky-100 text-sky-700"
                  showOnlineDot
                  isOnline={onlineUidSet.has(activePeerMenu.uid)}
                  onClick={() => {
                    const target = activePeerMenu;
                    setActivePeerMenu(null);
                    openAvatarViewer({
                      uid: target.uid,
                      name: target.name,
                      langCode: target.langCode,
                    });
                  }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {activePeerMenu.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {getLanguageDisplay(activePeerMenu.langCode).flag}{" "}
                    {getLanguageDisplay(activePeerMenu.langCode).name} ·{" "}
                    {onlineUidSet.has(activePeerMenu.uid)
                      ? "Online"
                      : "Member Premium"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePeerMenu(null)}
                className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = activePeerMenu;
                  setActivePeerMenu(null);
                  openAvatarViewer({
                    uid: target.uid,
                    name: target.name,
                    langCode: target.langCode,
                  });
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-extrabold text-left flex items-center justify-between cursor-pointer"
              >
                <span>Lihat Foto Profil (Hanya Lihat)</span>
                <Eye className="w-4 h-4 text-emerald-700" />
              </button>

              <button
                type="button"
                onClick={() => handleInsertMention(activePeerMenu.name)}
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-extrabold text-left flex items-center justify-between cursor-pointer"
              >
                <span>Mention @{formatMentionHandle(activePeerMenu.name)}</span>
                <Sparkles className="w-4 h-4 text-sky-600" />
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleOpenDmWithPeer({
                    uid: activePeerMenu.uid,
                    name: activePeerMenu.name,
                    langCode: activePeerMenu.langCode,
                  })
                }
                className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-extrabold text-left flex items-center justify-between cursor-pointer"
              >
                <span>Kirim Chat Privat (1-on-1)</span>
                <MessageCircle className="w-4 h-4 text-sky-600" />
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      uid: activePeerMenu.uid,
                      name: activePeerMenu.name,
                      messageId: activePeerMenu.messageId,
                    })
                  }
                  className="min-h-[42px] px-3 py-2 rounded-2xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Laporkan</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setBlockTarget({
                      uid: activePeerMenu.uid,
                      name: activePeerMenu.name,
                    })
                  }
                  className="min-h-[42px] px-3 py-2 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Blokir</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Online Members & Blocked Peers Modal */}
      {membersModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-2.5 sm:p-4"
          onClick={() => setMembersModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[82dvh] rounded-3xl bg-white border border-slate-200 flex flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Member Club &amp; Moderasi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMembersModalOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setMembersModalTab("online")}
                className={`min-h-[36px] rounded-xl text-xs font-extrabold cursor-pointer ${
                  membersModalTab === "online"
                    ? "bg-sky-500 text-white"
                    : "bg-white text-slate-600 border border-slate-200"
                }`}
              >
                Sedang Online ({onlineCount})
              </button>
              <button
                type="button"
                onClick={() => setMembersModalTab("blocked")}
                className={`min-h-[36px] rounded-xl text-xs font-extrabold cursor-pointer ${
                  membersModalTab === "blocked"
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200"
                }`}
              >
                Diblokir ({blockedPeers.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-2.5">
              {membersModalTab === "online" ? (
                onlineMembers.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    Belum ada member lain yang terdeteksi online.
                  </p>
                ) : (
                  onlineMembers.map((member) => {
                    const isSelf = member.isSelf || member.uid === selfUid;
                    return (
                      <div
                        key={member.uid}
                        className="rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProtectedProfileAvatar
                            photoDataUrl={
                              avatarsByUid[member.uid] ||
                              (isSelf ? userPhotoDataUrl : undefined)
                            }
                            displayName={member.displayName}
                            sizePx={40}
                            roundedClassName="rounded-xl"
                            fallbackClassName="bg-sky-100 text-sky-700"
                            showOnlineDot
                            isOnline={true}
                            onlineDotClassName="w-3 h-3 -bottom-0.5 -right-0.5 border-2 border-white"
                            onClick={() =>
                              openAvatarViewer({
                                uid: member.uid,
                                name: member.displayName,
                                langCode: member.langCode,
                                isOnline: true,
                              })
                            }
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                {member.displayName}
                                {isSelf ? " (Anda)" : ""}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase shrink-0">
                                Premium
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">
                              {member.langFlag} Sedang belajar {member.langName}
                            </p>
                          </div>
                        </div>

                        {!isSelf && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isKidsMode && (
                              <button
                                type="button"
                                onClick={() => handleInsertMention(member.displayName)}
                                className="min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer"
                              >
                                @Mention
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenDmWithPeer({
                                  uid: member.uid,
                                  name: member.displayName,
                                  langCode: member.langCode,
                                })
                              }
                              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Chat Privat
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )
              ) : blockedPeers.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Tidak ada pengguna yang sedang Anda blokir.
                </p>
              ) : (
                blockedPeers.map((peer) => (
                  <div
                    key={peer.uid}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                        {peer.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Pesan &amp; chat privat disembunyikan
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={moderatingBusy}
                      onClick={() => void handleUnblockPeer(peer)}
                      className="min-h-[36px] px-3 py-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer shrink-0"
                    >
                      Buka Blokir
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setReportTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900">
                  Laporkan {reportTarget.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih alasan laporan untuk menjaga kenyamanan komunitas.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {REPORT_REASONS.map((reason) => (
                <label
                  key={reason.id}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    reportReason === reason.id
                      ? "border-sky-400 bg-sky-50 text-sky-900"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  <input
                    type="radio"
                    name="club_report_reason"
                    value={reason.id}
                    checked={reportReason === reason.id}
                    onChange={() => setReportReason(reason.id)}
                    className="accent-sky-600"
                  />
                  <span>{reason.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={moderatingBusy}
                onClick={() => void handleSubmitReport()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {moderatingBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Kirim Laporan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block Confirmation Modal */}
      {blockTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setBlockTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-slate-900">
                Blokir {blockTarget.name}?
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Setelah diblokir, pesan dari <strong>{blockTarget.name}</strong> tidak akan tampil di Room Rame-Rame maupun Chat Privat. Anda bisa membuka blokir kapan saja lewat daftar member.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockTarget(null)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={moderatingBusy}
                onClick={() => void handleConfirmBlock()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {moderatingBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Ya, Blokir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Own Message Confirmation Modal */}
      {deleteMessageTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => {
            if (!deletingMessageId) setDeleteMessageTarget(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-slate-900">
                Hapus pesan ini?
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pesan Anda akan dihapus dari obrolan grup Superlingo Club dan tidak dapat dikembalikan.
              </p>
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 line-clamp-3 break-words">
                {deleteMessageTarget.preview}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(deletingMessageId)}
                onClick={() => setDeleteMessageTarget(null)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(deletingMessageId)}
                onClick={() => void handleConfirmDeleteMessage()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {deletingMessageId && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Ya, Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <ProtectedAvatarViewerModal
        isOpen={Boolean(viewerTarget)}
        photoDataUrl={
          viewerTarget
            ? avatarsByUid[viewerTarget.uid] ||
              (viewerTarget.uid === selfUid ? userPhotoDataUrl : undefined)
            : undefined
        }
        displayName={viewerTarget?.name || ""}
        viewerLabel={userEmail || selfName}
        isOnline={viewerTarget?.isOnline}
        subtitle={viewerTarget?.subtitle}
        onClose={() => setViewerTarget(null)}
      />
    </section>
  );
}
