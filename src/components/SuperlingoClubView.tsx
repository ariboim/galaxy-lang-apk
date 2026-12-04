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
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Flag,
  Globe,
  Languages,
  Loader2,
  MessageCircle,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { LANGUAGES } from "../data/languages";
import { getVirtualKeyboardConfig } from "../data/virtualKeyboards";
import {
  checkClubSentence,
  fetchClubBootstrap,
  fetchClubMessages,
  moderateClubUser,
  sendClubHeartbeat,
  sendClubMessage,
  translateClubMessage,
} from "../services/clubService";
import type {
  ClubBlockedPeer,
  ClubChannelType,
  ClubDailyTopic,
  ClubDirectThreadSummary,
  ClubMessage,
  ClubOnlineMember,
  ClubSentenceCheckResult,
  ClubTranslationResult,
  LanguageItem,
} from "../types";
import {
  applyVirtualBackspace,
  applyVirtualKeyInsertion,
  TutorVirtualKeyboard,
} from "./TutorVirtualKeyboard";

interface SuperlingoClubViewProps {
  activeLanguage: LanguageItem;
  userName?: string;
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

function getInitials(name: string): string {
  const parts = (name || "M").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
  userName,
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

  const [channelType, setChannelType] = useState<ClubChannelType>("group");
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

  const [autoTranslate, setAutoTranslate] = useState<boolean>(true);
  const [translationsByMsgId, setTranslationsByMsgId] = useState<
    Record<string, ClubTranslationResult>
  >({});
  const [translatingIds, setTranslatingIds] = useState<Record<string, boolean>>({});
  const [hiddenTranslationIds, setHiddenTranslationIds] = useState<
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

  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const isNearBottomRef = useRef(true);
  const forceScrollNextRef = useRef(true);
  const lastGroupCreatedAtRef = useRef<number>(0);
  const lastDmCreatedAtRef = useRef<number>(0);
  const attemptedAutoTranslateRef = useRef<Set<string>>(new Set());

  const virtualKeyboard = useMemo(
    () => getVirtualKeyboardConfig(practiceLang.code),
    [practiceLang.code]
  );

  const blockedSet = useMemo(() => new Set(blockedUids), [blockedUids]);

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

  const loadBootstrap = useCallback(async () => {
    setLoadingBootstrap(true);
    setBootstrapError(null);
    try {
      const data = await fetchClubBootstrap({
        langCode: practiceLangCode,
        limit: 25,
      });
      setSelfUid(data.selfUid || "");
      setSelfName(data.selfName || userName || "Member");
      setDailyTopic(data.dailyTopic);
      setOnlineMembers(data.onlineMembers || []);
      setOnlineCount(data.onlineCount || data.onlineMembers?.length || 1);
      setGroupMessages(data.messages || []);
      setGroupHasMore(Boolean(data.hasMore));
      setDmThreads(data.dmThreads || []);
      setBlockedUids(data.blockedUids || []);
      setBlockedPeers(data.blockedPeers || []);
      forceScrollNextRef.current = true;
    } catch (err) {
      setBootstrapError(
        err instanceof Error ? err.message : "Gagal membuka Superlingo Club."
      );
    } finally {
      setLoadingBootstrap(false);
    }
  }, [practiceLangCode, userName]);

  useEffect(() => {
    void loadBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Presence heartbeat every 25s (and when language/tab changes) while mounted & visible
  useEffect(() => {
    if (loadingBootstrap || bootstrapError) return;

    const runHeartbeat = () => {
      if (document.visibilityState !== "visible") return;
      const afterMs =
        channelType === "dm"
          ? lastDmCreatedAtRef.current
          : lastGroupCreatedAtRef.current;
      void sendClubHeartbeat({
        langCode: practiceLangCode,
        channelType,
        peerUid: channelType === "dm" ? activeDmPeer?.uid : undefined,
        afterMs: afterMs > 0 ? afterMs : undefined,
      })
        .then((res) => {
          setOnlineMembers(res.onlineMembers || []);
          setOnlineCount(res.onlineCount || res.onlineMembers?.length || 1);
          setDmThreads(res.dmThreads || []);
          setBlockedUids(res.blockedUids || []);
          if (res.newMessages && res.newMessages.length > 0) {
            if (channelType === "dm") {
              setDmMessages((prev) =>
                mergeUniqueMessages(prev, res.newMessages, "append")
              );
            } else {
              setGroupMessages((prev) =>
                mergeUniqueMessages(prev, res.newMessages, "append")
              );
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
    loadingBootstrap,
    practiceLangCode,
  ]);

  // Lightweight delta polling every 5s only while visible & mounted
  useEffect(() => {
    if (loadingBootstrap || bootstrapError) return;
    if (channelType === "dm" && !activeDmPeer?.uid) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const afterMs =
        channelType === "dm"
          ? lastDmCreatedAtRef.current
          : lastGroupCreatedAtRef.current;
      void fetchClubMessages({
        channelType,
        peerUid: channelType === "dm" ? activeDmPeer?.uid : undefined,
        afterMs: afterMs > 0 ? afterMs : undefined,
        limit: 25,
      })
        .then((res) => {
          if (res.messages && res.messages.length > 0) {
            if (channelType === "dm") {
              setDmMessages((prev) =>
                mergeUniqueMessages(prev, res.messages, "append")
              );
            } else {
              setGroupMessages((prev) =>
                mergeUniqueMessages(prev, res.messages, "append")
              );
            }
          }
        })
        .catch(() => null);
    }, DELTA_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [activeDmPeer?.uid, bootstrapError, channelType, loadingBootstrap]);

  // Throttled background auto-translation for recent foreign messages
  useEffect(() => {
    if (!autoTranslate || currentMessages.length === 0) return;
    const recentForeign = currentMessages
      .slice(-8)
      .filter(
        (m) =>
          m.senderLangCode !== "id" &&
          !translationsByMsgId[m.id] &&
          !translatingIds[m.id] &&
          !attemptedAutoTranslateRef.current.has(m.id)
      );
    if (recentForeign.length === 0) return;

    let cancelled = false;
    const run = async () => {
      for (const msg of recentForeign.slice(0, 4)) {
        if (cancelled) break;
        attemptedAutoTranslateRef.current.add(msg.id);
        setTranslatingIds((prev) => ({ ...prev, [msg.id]: true }));
        try {
          const res = await translateClubMessage(
            msg.content,
            msg.senderLangCode,
            "id"
          );
          if (!cancelled) {
            setTranslationsByMsgId((prev) => ({ ...prev, [msg.id]: res }));
          }
        } catch {
          // ignore transient translation error
        } finally {
          if (!cancelled) {
            setTranslatingIds((prev) => {
              const copy = { ...prev };
              delete copy[msg.id];
              return copy;
            });
          }
        }
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [autoTranslate, currentMessages, translatingIds, translationsByMsgId]);

  const handleToggleManualTranslate = async (msg: ClubMessage) => {
    if (translationsByMsgId[msg.id]) {
      setHiddenTranslationIds((prev) => ({
        ...prev,
        [msg.id]: !prev[msg.id],
      }));
      return;
    }
    setTranslatingIds((prev) => ({ ...prev, [msg.id]: true }));
    try {
      const res = await translateClubMessage(
        msg.content,
        msg.senderLangCode,
        "id"
      );
      setTranslationsByMsgId((prev) => ({ ...prev, [msg.id]: res }));
      setHiddenTranslationIds((prev) => ({ ...prev, [msg.id]: false }));
    } catch {
      setComposerFeedback({
        tone: "error",
        text: "Gagal menerjemahkan pesan tersebut.",
      });
    } finally {
      setTranslatingIds((prev) => {
        const copy = { ...prev };
        delete copy[msg.id];
        return copy;
      });
    }
  };

  const handleOpenDmWithPeer = async (peer: {
    uid: string;
    name: string;
    langCode: string;
  }) => {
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
    forceScrollNextRef.current = true;
    try {
      const res = await fetchClubMessages({
        channelType: "dm",
        peerUid: peer.uid,
        limit: 25,
      });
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
  };

  const handleLoadOlderMessages = async () => {
    const oldest = currentMessages[0];
    if (!oldest || loadingOlder) return;
    const feedEl = feedRef.current;
    const prevScrollHeight = feedEl?.scrollHeight || 0;
    const prevScrollTop = feedEl?.scrollTop || 0;
    setLoadingOlder(true);
    try {
      const res = await fetchClubMessages({
        channelType,
        peerUid: channelType === "dm" ? activeDmPeer?.uid : undefined,
        beforeMs: oldest.createdAtMs,
        limit: 25,
      });
      if (channelType === "dm") {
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
      const created = await sendClubMessage({
        channelType,
        recipientUid: channelType === "dm" ? activeDmPeer?.uid : undefined,
        recipientName: channelType === "dm" ? activeDmPeer?.name : undefined,
        langCode: practiceLangCode,
        content: cleanText,
      });
      if (channelType === "dm") {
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
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">
                <Crown className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
                <span>PREMIUM</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              Komunitas praktik bahasa aktif · {selfName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAutoTranslate((v) => !v)}
            title="Auto-terjemah pesan bahasa asing"
            className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              autoTranslate
                ? "bg-sky-50 border-sky-200 text-sky-800"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {autoTranslate ? "Auto-Terjemah ON" : "Auto-Terjemah OFF"}
            </span>
            <span className="sm:hidden">{autoTranslate ? "ID ON" : "ID OFF"}</span>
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

      {/* Channel Switcher */}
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
          {channelType === "group" && dailyTopic && (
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
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                      {activeDmPeer.name}
                    </span>
                    <span className="text-xs">
                      {getLanguageDisplay(activeDmPeer.langCode).flag}
                    </span>
                    {onlineMembers.some((m) => m.uid === activeDmPeer.uid) && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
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
                    Chat Privat 1-on-1 Sesama Member Premium
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Gunakan chat privat untuk saling berkenalan &amp; berlatih bahasa dengan sopan. Dilarang spam atau promosi.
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
                    Tap nama member di <strong>Room Rame-Rame</strong> atau buka daftar <strong>{onlineCount} Online</strong> untuk memulai latihan privat 1-on-1.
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
                          <div className="relative w-10 h-10 rounded-xl bg-sky-100 text-sky-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                            {getInitials(thread.peerName)}
                            {thread.isPeerOnline && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                            )}
                          </div>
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
                    const langMeta = getLanguageDisplay(msg.senderLangCode);
                    const translation = translationsByMsgId[msg.id];
                    const isTranslating = Boolean(translatingIds[msg.id]);
                    const isForeign = msg.senderLangCode !== "id";
                    const showTranslationBox =
                      Boolean(translation) &&
                      !translation?.sameLanguage &&
                      translation?.translatedText &&
                      !hiddenTranslationIds[msg.id];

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
                                className="inline-flex items-center gap-1.5 font-extrabold text-xs text-slate-900 hover:text-sky-700 cursor-pointer"
                              >
                                <span className="w-5 h-5 rounded-md bg-sky-100 text-sky-700 text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                                  {getInitials(msg.senderName)}
                                </span>
                                <span className="underline decoration-slate-300 underline-offset-2">
                                  {msg.senderName}
                                </span>
                              </button>
                            ) : (
                              <span className="text-xs font-extrabold text-sky-50">
                                Anda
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

                          {/* Translation Toggle for Foreign Messages */}
                          {isForeign && (
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                disabled={isTranslating}
                                onClick={() => void handleToggleManualTranslate(msg)}
                                className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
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

              {showScrollToBottom && (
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
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                  {getInitials(activePeerMenu.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {activePeerMenu.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {getLanguageDisplay(activePeerMenu.langCode).flag}{" "}
                    {getLanguageDisplay(activePeerMenu.langCode).name} · Member Premium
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
                          <div className="relative w-10 h-10 rounded-xl bg-sky-100 text-sky-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                            {getInitials(member.displayName)}
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                          </div>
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
                            <button
                              type="button"
                              onClick={() => handleInsertMention(member.displayName)}
                              className="min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer"
                            >
                              @Mention
                            </button>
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
    </section>
  );
}
