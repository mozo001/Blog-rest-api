import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  BookOpen,
  PenSquare,
  ShieldCheck,
  Award,
  Heart,
  MessageSquare,
  LogOut,
  UserCheck,
  UserX,
  KeyRound,
  Mail,
  Lock,
  Sparkles,
  WifiOff,
  Server,
  Trash2,
  Edit3,
  Plus,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  User,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

const DEFAULT_API_BASE = "http://localhost:8000";

const ROLES = {
  READER: "READER",
  AUTHOR: "AUTHOR",
  EDITOR: "EDITOR",
  ADMIN: "ADMIN",
};

const INITIAL_DEMO_USERS = [
  {
    id: 1,
    email: "reader@editorial.dev",
    full_name: "Nadia Rahman",
    role: "READER",
    is_email_verified: true,
    is_blocked: false,
    is_active: true,
  },
  {
    id: 2,
    email: "author@editorial.dev",
    full_name: "Tariq Mahmud",
    role: "AUTHOR",
    is_email_verified: true,
    is_blocked: false,
    is_active: true,
  },
  {
    id: 3,
    email: "editor@editorial.dev",
    full_name: "Farhana Karim",
    role: "EDITOR",
    is_email_verified: true,
    is_blocked: false,
    is_active: true,
  },
  {
    id: 4,
    email: "admin@editorial.dev",
    full_name: "Sajid Hossain",
    role: "ADMIN",
    is_email_verified: true,
    is_blocked: false,
    is_active: true,
  },
];

const INITIAL_DEMO_POSTS = [
  {
    id: 101,
    title: "Designing Granular RBAC in Django 6.1 & DRF",
    slug: "designing-granular-rbac-in-django-6-1-drf",
    description:
      "How to pair custom permission classes, account block checks, and clean serializer boundaries across editorial roles.",
    content:
      "Role-based access control shines when every layer enforces intent rather than assuming frontend discipline.\n\nIn a multi-role publishing platform, READERS can react and comment, AUTHORS own creation and editing of their own drafts, EDITORS curate ranking and editorial badges, and ADMINS govern account health via block/unblock states.\n\nBy checking both is_active and is_blocked inside permission helpers—and blocking token issuance for blocked users—you keep moderation immediate and consistent across every endpoint.",
    author: 2,
    author_email: "author@editorial.dev",
    author_name: "Tariq Mahmud",
    rank: 95,
    badge: "Editor's Pick",
    like_count: 14,
    comment_count: 2,
    liked_by_me: false,
    created_at: "2026-12-03T14:20:00Z",
    updated_at: "2026-12-03T14:20:00Z",
  },
  {
    id: 102,
    title: "OTP Authentication Flows That Feel Effortless",
    slug: "otp-authentication-flows-that-feel-effortless",
    description:
      "Practical patterns for registration verification, passwordless OTP sign-in, and time-bounded password resets.",
    content:
      "One-time passcodes work best when prior unused codes for the same purpose are automatically retired on regeneration and expiry timestamps are enforced strictly on the server.\n\nWhether you switch between console output during local Docker development and SMTP delivery in production, keeping clear UI states for requesting and verifying OTPs prevents user confusion.",
    author: 2,
    author_email: "author@editorial.dev",
    author_name: "Tariq Mahmud",
    rank: 70,
    badge: "Deep Dive",
    like_count: 9,
    comment_count: 1,
    liked_by_me: true,
    created_at: "2026-12-02T09:10:00Z",
    updated_at: "2026-12-02T09:10:00Z",
  },
  {
    id: 103,
    title: "PostgreSQL 17 & Docker Workflows for Fast Iteration",
    slug: "postgresql-17-and-docker-workflows-for-fast-iteration",
    description:
      "Keeping local container health checks, migrations, and API testing smooth from day one.",
    content:
      "Pairing a healthy PostgreSQL 17 container with a Django service makes local testing predictable.\n\nAlways verify migrations after updating model fields like OTP codes or role choices, and inspect logs whenever an import or URL path changes.",
    author: 2,
    author_email: "author@editorial.dev",
    author_name: "Tariq Mahmud",
    rank: 40,
    badge: "Engineering",
    like_count: 5,
    comment_count: 0,
    liked_by_me: false,
    created_at: "2026-12-01T18:45:00Z",
    updated_at: "2026-12-01T18:45:00Z",
  },
];

const INITIAL_DEMO_COMMENTS = {
  "designing-granular-rbac-in-django-6-1-drf": [
    {
      id: 501,
      user: 3,
      user_email: "editor@editorial.dev",
      user_name: "Farhana Karim",
      content: "Separating rank/badge updates into a dedicated editor endpoint keeps author update serializers clean.",
      created_at: "2026-12-03T15:05:00Z",
    },
    {
      id: 502,
      user: 1,
      user_email: "reader@editorial.dev",
      user_name: "Nadia Rahman",
      content: "Super clear breakdown of how reader vs. author permissions differ.",
      created_at: "2026-12-03T16:12:00Z",
    },
  ],
  "otp-authentication-flows-that-feel-effortless": [
    {
      id: 503,
      user: 4,
      user_email: "admin@editorial.dev",
      user_name: "Sajid Hossain",
      content: "Invalidating older unused OTPs on re-request saves a lot of support headaches.",
      created_at: "2026-12-02T11:30:00Z",
    },
  ],
};

function slugifyTitle(title) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") || `post-${Date.now()}`
  );
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function extractErrorMessage(errData, fallback = "Something went wrong.") {
  if (!errData) return fallback;
  if (typeof errData === "string") return errData;
  if (errData.detail) return String(errData.detail);
  if (errData.non_field_errors) {
    return Array.isArray(errData.non_field_errors)
      ? errData.non_field_errors.join(" ")
      : String(errData.non_field_errors);
  }
  if (typeof errData === "object") {
    const parts = [];
    for (const [key, val] of Object.entries(errData)) {
      const text = Array.isArray(val) ? val.join(" ") : String(val);
      parts.push(key === "detail" ? text : `${key}: ${text}`);
    }
    if (parts.length) return parts.join(" • ");
  }
  return fallback;
}

function RoleBadge({ role }) {
  const styles = {
    ADMIN: "bg-rose-100 text-rose-900 border-rose-300",
    EDITOR: "bg-amber-100 text-amber-900 border-amber-300",
    AUTHOR: "bg-emerald-100 text-emerald-900 border-emerald-300",
    READER: "bg-stone-200 text-stone-800 border-stone-300",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide border ${
        styles[role] || styles.READER
      }`}
    >
      {role || "READER"}
    </span>
  );
}

export default function App() {
  // API Base URL & Demo Mode
  const [apiBase, setApiBase] = useState(() => {
    try {
      return localStorage.getItem("drf_blog_api_base") || DEFAULT_API_BASE;
    } catch {
      return DEFAULT_API_BASE;
    }
  });
  const [demoMode, setDemoMode] = useState(() => {
    try {
      return localStorage.getItem("drf_blog_demo_mode") === "true";
    } catch {
      return false;
    }
  });

  // Tokens & Current User
  const [accessToken, setAccessToken] = useState(() => {
    try {
      return localStorage.getItem("drf_blog_access") || "";
    } catch {
      return "";
    }
  });
  const [refreshToken, setRefreshToken] = useState(() => {
    try {
      return localStorage.getItem("drf_blog_refresh") || "";
    } catch {
      return "";
    }
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("drf_blog_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Navigation & Feedback
  const [activeTab, setActiveTab] = useState("feed"); // "feed" | "auth" | "studio" | "admin"
  const [authSubTab, setAuthSubTab] = useState("login"); // "login" | "register" | "otp-login" | "reset"
  const [banner, setBanner] = useState(null); // { type: "success" | "error" | "info", text: string }

  // Feed & Post Selection
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Author Create/Edit Form
  const [editingPost, setEditingPost] = useState(null);
  const [postTitle, setPostTitle] = useState("");
  const [postDescription, setPostDescription] = useState("");
  const [postContent, setPostContent] = useState("");
  const [submittingPost, setSubmittingPost] = useState(false);

  // Editor Rank & Badge Drawer/Modal State
  const [rankingSlug, setRankingSlug] = useState(null);
  const [rankValue, setRankValue] = useState(50);
  const [badgeValue, setBadgeValue] = useState("");

  // Demo Store State (for offline/CORS preview mode)
  const [demoUsers, setDemoUsers] = useState(INITIAL_DEMO_USERS);
  const [demoPosts, setDemoPosts] = useState(INITIAL_DEMO_POSTS);
  const [demoCommentsBySlug, setDemoCommentsBySlug] = useState(INITIAL_DEMO_COMMENTS);
  const [pendingDemoOtp, setPendingDemoOtp] = useState(null); // { email, purpose, code }
  const [adminUserIdInput, setAdminUserIdInput] = useState("");

  // Auth Forms
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regEmail, setRegEmail] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState("READER");
  const [regOtp, setRegOtp] = useState("");
  const [regOtpSent, setRegOtpSent] = useState(false);

  const [otpLoginEmail, setOtpLoginEmail] = useState("");
  const [otpLoginCode, setOtpLoginCode] = useState("");
  const [loginOtpSent, setLoginOtpSent] = useState(false);

  const [resetEmail, setResetEmail] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetOtpSent, setResetOtpSent] = useState(false);

  const [profileName, setProfileName] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Refs to avoid stale closures in async token refresh
  const tokensRef = useRef({ accessToken, refreshToken, apiBase, demoMode });
  useEffect(() => {
    tokensRef.current = { accessToken, refreshToken, apiBase, demoMode };
  }, [accessToken, refreshToken, apiBase, demoMode]);

  useEffect(() => {
    try {
      localStorage.setItem("drf_blog_api_base", apiBase);
    } catch {}
  }, [apiBase]);

  useEffect(() => {
    try {
      localStorage.setItem("drf_blog_demo_mode", String(demoMode));
    } catch {}
  }, [demoMode]);

  useEffect(() => {
    setProfileName(currentUser?.full_name || "");
    try {
      if (currentUser) {
        localStorage.setItem("drf_blog_user", JSON.stringify(currentUser));
      } else {
        localStorage.removeItem("drf_blog_user");
      }
    } catch {}
  }, [currentUser]);

  const notify = useCallback((type, text) => {
    setBanner({ type, text });
  }, []);

  const persistSession = useCallback((payload) => {
    const nextAccess = payload?.access || "";
    const nextRefresh = payload?.refresh || "";
    const nextUser = payload?.user || null;

    setAccessToken(nextAccess);
    setRefreshToken(nextRefresh);
    if (nextUser) {
      setCurrentUser(nextUser);
    }
    try {
      if (nextAccess) localStorage.setItem("drf_blog_access", nextAccess);
      else localStorage.removeItem("drf_blog_access");
      if (nextRefresh) localStorage.setItem("drf_blog_refresh", nextRefresh);
      else localStorage.removeItem("drf_blog_refresh");
    } catch {}
  }, []);

  const clearSession = useCallback(
    (message = "Signed out.") => {
      persistSession({ access: "", refresh: "", user: null });
      notify("info", message);
    },
    [persistSession, notify]
  );

  // Authenticated API helper with automatic refresh on 401
  const apiFetch = useCallback(
    async (path, options = {}, allowRetry = true) => {
      const { accessToken: curAccess, refreshToken: curRefresh, apiBase: base } = tokensRef.current;
      const cleanBase = (base || DEFAULT_API_BASE).replace(/\/+$/, "");
      const cleanPath = path.startsWith("/") ? path : `/${path}`;
      const url = `${cleanBase}${cleanPath}`;

      const headers = new Headers(options.headers || {});
      if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      if (curAccess && !options.skipAuth) {
        headers.set("Authorization", `Bearer ${curAccess}`);
      }

      let response;
      try {
        response = await fetch(url, { ...options, headers });
      } catch (networkErr) {
        const err = new Error(
          `Network error reaching ${cleanBase}. Check that Django is running and CORS allows this origin, or toggle Demo Preview Mode.`
        );
        err.isNetworkError = true;
        throw err;
      }

      if (response.status === 401 && allowRetry && curRefresh && !options.skipRefresh) {
        try {
          const refreshRes = await fetch(`${cleanBase}/api/accounts/token/refresh/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh: curRefresh }),
          });
          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            if (refreshData?.access) {
              setAccessToken(refreshData.access);
              try {
                localStorage.setItem("drf_blog_access", refreshData.access);
              } catch {}
              tokensRef.current.accessToken = refreshData.access;
              return apiFetch(path, options, false);
            }
          }
        } catch {
          // Fall through to session expiration
        }
        clearSession("Session expired. Please sign in again.");
      }

      let parsed = null;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          parsed = await response.json();
        } catch {
          parsed = null;
        }
      } else {
        const text = await response.text();
        parsed = text ? { detail: text } : null;
      }

      if (!response.ok) {
        const err = new Error(extractErrorMessage(parsed, `Request failed (${response.status})`));
        err.status = response.status;
        err.data = parsed;
        throw err;
      }

      return parsed;
    },
    [clearSession]
  );

  // Fetch current user profile (/api/accounts/me/)
  const fetchCurrentUserProfile = useCallback(async () => {
    if (demoMode) return;
    if (!tokensRef.current.accessToken) return;
    try {
      const profile = await apiFetch("/api/accounts/me/");
      setCurrentUser(profile);
    } catch (err) {
      if (err.status === 403) {
        notify("error", err.message || "Your account is inactive or blocked.");
      }
    }
  }, [apiFetch, demoMode, notify]);

  // Load posts from backend or demo store
  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      if (demoMode) {
        const sorted = [...demoPosts].sort((a, b) => {
          if ((b.rank ?? 0) !== (a.rank ?? 0)) return (b.rank ?? 0) - (a.rank ?? 0);
          return new Date(b.created_at) - new Date(a.created_at);
        });
        setPosts(sorted);
        setLoadingPosts(false);
        return;
      }

      const data = await apiFetch("/api/blog/blogs/", { skipAuth: !accessToken });
      const list = Array.isArray(data) ? data : data?.results || [];
      const sorted = [...list].sort((a, b) => {
        if ((b.rank ?? 0) !== (a.rank ?? 0)) return (b.rank ?? 0) - (a.rank ?? 0);
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      });
      setPosts(sorted);
    } catch (err) {
      notify("error", err.message);
    } finally {
      setLoadingPosts(false);
    }
  }, [demoMode, demoPosts, apiFetch, accessToken, notify]);

  // Load comments for selected post
  const loadComments = useCallback(
    async (slug) => {
      if (!slug) {
        setComments([]);
        return;
      }
      setLoadingComments(true);
      try {
        if (demoMode) {
          setComments(demoCommentsBySlug[slug] || []);
          setLoadingComments(false);
          return;
        }
        const data = await apiFetch(`/api/blog/blogs/${slug}/comments/`, { skipAuth: !accessToken });
        setComments(Array.isArray(data) ? data : data?.results || []);
      } catch (err) {
        notify("error", err.message);
      } finally {
        setLoadingComments(false);
      }
    },
    [demoMode, demoCommentsBySlug, apiFetch, accessToken, notify]
  );

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (!demoMode && accessToken) {
      fetchCurrentUserProfile();
    }
  }, [demoMode, accessToken, fetchCurrentUserProfile]);

  useEffect(() => {
    if (selectedSlug) {
      loadComments(selectedSlug);
    }
  }, [selectedSlug, loadComments]);

  const selectedPost = useMemo(
    () => posts.find((p) => p.slug === selectedSlug) || null,
    [posts, selectedSlug]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.author_name || p.author_email || "").toLowerCase().includes(q) ||
        (p.badge || "").toLowerCase().includes(q)
    );
  }, [posts, searchQuery]);

  // Role capability helpers
  const isAuthenticatedAndClear = Boolean(
    currentUser && currentUser.is_active !== false && !currentUser.is_blocked
  );
  const userRole = currentUser?.role || ROLES.READER;
  const canAuthorPost =
    isAuthenticatedAndClear && (userRole === ROLES.AUTHOR || userRole === ROLES.ADMIN);
  const canEditRankBadge =
    isAuthenticatedAndClear && (userRole === ROLES.EDITOR || userRole === ROLES.ADMIN);
  const isAdmin = isAuthenticatedAndClear && userRole === ROLES.ADMIN;

  const canModifyPost = useCallback(
    (post) => {
      if (!isAuthenticatedAndClear || !post) return false;
      if (userRole === ROLES.ADMIN) return true;
      if (userRole !== ROLES.AUTHOR) return false;
      return (
        post.author === currentUser.id ||
        (post.author_email && currentUser.email && post.author_email === currentUser.email)
      );
    },
    [isAuthenticatedAndClear, userRole, currentUser]
  );

  const canDeleteComment = useCallback(
    (comment) => {
      if (!isAuthenticatedAndClear || !comment) return false;
      if (userRole === ROLES.ADMIN) return true;
      return (
        comment.user === currentUser.id ||
        comment.author === currentUser.id ||
        (comment.user_email && currentUser.email && comment.user_email === currentUser.email)
      );
    },
    [isAuthenticatedAndClear, userRole, currentUser]
  );

  // Demo quick-switch login
  const handleDemoQuickLogin = (demoUser) => {
    setDemoMode(true);
    persistSession({
      access: `demo-access-${demoUser.id}-${Date.now()}`,
      refresh: `demo-refresh-${demoUser.id}-${Date.now()}`,
      user: demoUser,
    });
    notify("success", `Signed in in Demo Mode as ${demoUser.full_name} (${demoUser.role}).`);
  };

  // Auth handlers
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        const found = demoUsers.find((u) => u.email.toLowerCase() === loginEmail.trim().toLowerCase());
        if (!found) throw new Error("No demo account found with that email.");
        if (found.is_blocked || !found.is_active) {
          throw new Error("This account is blocked or inactive.");
        }
        persistSession({
          access: `demo-access-${found.id}`,
          refresh: `demo-refresh-${found.id}`,
          user: found,
        });
        notify("success", `Logged in as ${found.email} (${found.role}).`);
        setActiveTab("feed");
        return;
      }

      const data = await apiFetch(
        "/api/accounts/login/",
        {
          method: "POST",
          body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
          skipAuth: true,
        },
        false
      );
      persistSession(data);
      notify("success", "Logged in successfully.");
      setLoginPassword("");
      setActiveTab("feed");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        const code = "482910";
        const newUser = {
          id: Date.now(),
          email: regEmail.trim().toLowerCase(),
          full_name: regFullName.trim() || "New Member",
          role: regRole,
          is_email_verified: false,
          is_blocked: false,
          is_active: false,
        };
        setDemoUsers((prev) => {
          const others = prev.filter((u) => u.email !== newUser.email);
          return [...others, newUser];
        });
        setPendingDemoOtp({ email: newUser.email, purpose: "REGISTRATION", code });
        setRegOtpSent(true);
        notify("info", `Demo Registration OTP sent: ${code}`);
        return;
      }

      await apiFetch(
        "/api/accounts/register/",
        {
          method: "POST",
          body: JSON.stringify({
            email: regEmail.trim(),
            full_name: regFullName.trim(),
            password: regPassword,
            role: regRole,
          }),
          skipAuth: true,
        },
        false
      );
      setRegOtpSent(true);
      notify("success", "Registration initiated. Check your email/logs for the OTP.");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyRegistrationOtp = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        if (!pendingDemoOtp || regOtp.trim() !== pendingDemoOtp.code) {
          throw new Error("Invalid OTP. Try 482910 in Demo Mode.");
        }
        let activatedUser = null;
        setDemoUsers((prev) =>
          prev.map((u) => {
            if (u.email === regEmail.trim().toLowerCase()) {
              activatedUser = { ...u, is_active: true, is_email_verified: true };
              return activatedUser;
            }
            return u;
          })
        );
        if (activatedUser) {
          persistSession({
            access: `demo-access-${activatedUser.id}`,
            refresh: `demo-refresh-${activatedUser.id}`,
            user: activatedUser,
          });
        }
        setPendingDemoOtp(null);
        setRegOtpSent(false);
        setRegOtp("");
        notify("success", "Email verified and account activated!");
        setActiveTab("feed");
        return;
      }

      const data = await apiFetch(
        "/api/accounts/register/verify-otp/",
        {
          method: "POST",
          body: JSON.stringify({ email: regEmail.trim(), otp: regOtp.trim() }),
          skipAuth: true,
        },
        false
      );
      persistSession(data);
      setRegOtpSent(false);
      setRegOtp("");
      setRegPassword("");
      notify("success", "Account verified and JWT session started!");
      setActiveTab("feed");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRequestLoginOtp = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        const code = "739104";
        setPendingDemoOtp({ email: otpLoginEmail.trim().toLowerCase(), purpose: "LOGIN", code });
        setLoginOtpSent(true);
        notify("info", `Demo Login OTP generated: ${code}`);
        return;
      }

      await apiFetch(
        "/api/accounts/login/request-otp/",
        {
          method: "POST",
          body: JSON.stringify({ email: otpLoginEmail.trim() }),
          skipAuth: true,
        },
        false
      );
      setLoginOtpSent(true);
      notify("success", "Login OTP sent.");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        if (!pendingDemoOtp || otpLoginCode.trim() !== pendingDemoOtp.code) {
          throw new Error("Invalid Login OTP. Try 739104 in Demo Mode.");
        }
        const found =
          demoUsers.find((u) => u.email === otpLoginEmail.trim().toLowerCase()) || demoUsers[0];
        if (found.is_blocked || !found.is_active) {
          throw new Error("Account is blocked or inactive.");
        }
        persistSession({
          access: `demo-access-${found.id}`,
          refresh: `demo-refresh-${found.id}`,
          user: found,
        });
        setLoginOtpSent(false);
        setOtpLoginCode("");
        setPendingDemoOtp(null);
        notify("success", `Signed in via OTP as ${found.email}.`);
        setActiveTab("feed");
        return;
      }

      const data = await apiFetch(
        "/api/accounts/login/verify-otp/",
        {
          method: "POST",
          body: JSON.stringify({ email: otpLoginEmail.trim(), otp: otpLoginCode.trim() }),
          skipAuth: true,
        },
        false
      );
      persistSession(data);
      setLoginOtpSent(false);
      setOtpLoginCode("");
      notify("success", "Signed in via OTP!");
      setActiveTab("feed");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRequestPasswordReset = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        const code = "915260";
        setPendingDemoOtp({ email: resetEmail.trim().toLowerCase(), purpose: "RESET", code });
        setResetOtpSent(true);
        notify("info", `Demo Password Reset OTP: ${code}`);
        return;
      }

      await apiFetch(
        "/api/accounts/password-reset/request/",
        {
          method: "POST",
          body: JSON.stringify({ email: resetEmail.trim() }),
          skipAuth: true,
        },
        false
      );
      setResetOtpSent(true);
      notify("success", "Password reset OTP sent.");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyPasswordReset = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        if (!pendingDemoOtp || resetOtp.trim() !== pendingDemoOtp.code) {
          throw new Error("Invalid Reset OTP. Try 915260 in Demo Mode.");
        }
        setResetOtpSent(false);
        setResetOtp("");
        setResetNewPassword("");
        setPendingDemoOtp(null);
        notify("success", "Password reset successful in Demo Mode. You can log in now.");
        setAuthSubTab("login");
        return;
      }

      await apiFetch(
        "/api/accounts/password-reset/verify/",
        {
          method: "POST",
          body: JSON.stringify({
            email: resetEmail.trim(),
            otp: resetOtp.trim(),
            new_password: resetNewPassword,
          }),
          skipAuth: true,
        },
        false
      );
      setResetOtpSent(false);
      setResetOtp("");
      setResetNewPassword("");
      notify("success", "Password reset successful. Sign in with your new password.");
      setAuthSubTab("login");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (demoMode) {
        const updated = { ...currentUser, full_name: profileName.trim() };
        setCurrentUser(updated);
        setDemoUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        notify("success", "Profile updated.");
        return;
      }

      const updated = await apiFetch("/api/accounts/me/", {
        method: "PATCH",
        body: JSON.stringify({ full_name: profileName.trim() }),
      });
      setCurrentUser(updated);
      notify("success", "Profile updated on server.");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Admin block / unblock
  const handleModerationAction = async (userId, action) => {
    const idNum = Number(userId);
    if (!idNum) {
      notify("error", "Please provide a valid numeric user ID.");
      return;
    }
    setAuthLoading(true);
    try {
      if (demoMode) {
        if (currentUser && idNum === currentUser.id && action === "block") {
          throw new Error("You cannot block your own account.");
        }
        setDemoUsers((prev) =>
          prev.map((u) => {
            if (u.id !== idNum) return u;
            return action === "block"
              ? { ...u, is_blocked: true, is_active: false }
              : { ...u, is_blocked: false, is_active: true };
          })
        );
        notify("success", `Demo user #${idNum} ${action === "block" ? "blocked" : "unblocked"}.`);
        return;
      }

      const res = await apiFetch(`/api/accounts/users/${idNum}/${action}/`, {
        method: "POST",
      });
      notify("success", res?.detail || `User #${idNum} ${action}ed.`);
    } catch (err) {
      notify("error", err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Blog CRUD handlers
  const startCreatePost = () => {
    setEditingPost(null);
    setPostTitle("");
    setPostDescription("");
    setPostContent("");
    setActiveTab("studio");
  };

  const startEditPost = (post) => {
    setEditingPost(post);
    setPostTitle(post.title || "");
    setPostDescription(post.description || "");
    setPostContent(post.content || "");
    setActiveTab("studio");
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) {
      notify("error", "Title and content are required.");
      return;
    }
    setSubmittingPost(true);
    try {
      if (demoMode) {
        if (editingPost) {
          setDemoPosts((prev) =>
            prev.map((p) =>
              p.slug === editingPost.slug
                ? {
                    ...p,
                    title: postTitle.trim(),
                    description: postDescription.trim(),
                    content: postContent.trim(),
                    updated_at: new Date().toISOString(),
                  }
                : p
            )
          );
          notify("success", "Post updated in Demo Mode.");
        } else {
          const baseSlug = slugifyTitle(postTitle);
          const uniqueSlug = demoPosts.some((p) => p.slug === baseSlug)
            ? `${baseSlug}-${Math.floor(Math.random() * 1000)}`
            : baseSlug;
          const created = {
            id: Date.now(),
            title: postTitle.trim(),
            slug: uniqueSlug,
            description: postDescription.trim(),
            content: postContent.trim(),
            author: currentUser.id,
            author_email: currentUser.email,
            author_name: currentUser.full_name || currentUser.email,
            rank: 0,
            badge: null,
            like_count: 0,
            comment_count: 0,
            liked_by_me: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setDemoPosts((prev) => [created, ...prev]);
          setSelectedSlug(created.slug);
          notify("success", "Post published in Demo Mode.");
        }
        setEditingPost(null);
        setPostTitle("");
        setPostDescription("");
        setPostContent("");
        setActiveTab("feed");
        return;
      }

      if (editingPost) {
        const updated = await apiFetch(`/api/blog/blogs/${editingPost.slug}/`, {
          method: "PATCH",
          body: JSON.stringify({
            title: postTitle.trim(),
            description: postDescription.trim(),
            content: postContent.trim(),
          }),
        });
        setSelectedSlug(updated?.slug || editingPost.slug);
        notify("success", "Blog post updated.");
      } else {
        const created = await apiFetch("/api/blog/blogs/", {
          method: "POST",
          body: JSON.stringify({
            title: postTitle.trim(),
            description: postDescription.trim(),
            content: postContent.trim(),
          }),
        });
        if (created?.slug) setSelectedSlug(created.slug);
        notify("success", "Blog post created.");
      }

      setEditingPost(null);
      setPostTitle("");
      setPostDescription("");
      setPostContent("");
      await loadPosts();
      setActiveTab("feed");
    } catch (err) {
      notify("error", err.message);
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleDeletePost = async (post) => {
    try {
      if (demoMode) {
        setDemoPosts((prev) => prev.filter((p) => p.slug !== post.slug));
        if (selectedSlug === post.slug) setSelectedSlug(null);
        notify("info", `Deleted "${post.title}".`);
        return;
      }

      await apiFetch(`/api/blog/blogs/${post.slug}/`, { method: "DELETE" });
      if (selectedSlug === post.slug) setSelectedSlug(null);
      notify("info", "Blog post deleted.");
      await loadPosts();
    } catch (err) {
      notify("error", err.message);
    }
  };

  // Editor Rank & Badge
  const openRankBadgeEditor = (post) => {
    setRankingSlug(post.slug);
    setRankValue(post.rank ?? 0);
    setBadgeValue(post.badge || "");
  };

  const handleSaveRankBadge = async (e) => {
    e.preventDefault();
    if (!rankingSlug) return;
    try {
      if (demoMode) {
        setDemoPosts((prev) =>
          prev.map((p) =>
            p.slug === rankingSlug
              ? {
                  ...p,
                  rank: Number(rankValue) || 0,
                  badge: badgeValue.trim() ? badgeValue.trim() : null,
                }
              : p
          )
        );
        setRankingSlug(null);
        notify("success", "Updated post rank & badge in Demo Mode.");
        return;
      }

      await apiFetch(`/api/blog/blogs/${rankingSlug}/rank-badge/`, {
        method: "PATCH",
        body: JSON.stringify({
          rank: Number(rankValue) || 0,
          badge: badgeValue.trim() ? badgeValue.trim() : null,
        }),
      });
      setRankingSlug(null);
      notify("success", "Post rank and badge updated.");
      await loadPosts();
    } catch (err) {
      notify("error", err.message);
    }
  };

  // Like / Unlike toggle
  const handleToggleLike = async (post) => {
    if (!isAuthenticatedAndClear) {
      notify("error", "Sign in with an active, unblocked account to like posts.");
      setActiveTab("auth");
      return;
    }

    try {
      if (demoMode) {
        const currentlyLiked = Boolean(post.liked_by_me);
        setDemoPosts((prev) =>
          prev.map((p) =>
            p.slug === post.slug
              ? {
                  ...p,
                  liked_by_me: !currentlyLiked,
                  like_count: Math.max(0, (p.like_count ?? 0) + (currentlyLiked ? -1 : 1)),
                }
              : p
          )
        );
        notify("info", currentlyLiked ? "Removed like." : "Liked post.");
        return;
      }

      if (post.liked_by_me) {
        await apiFetch(`/api/blog/blogs/${post.slug}/like/`, { method: "DELETE" });
        notify("info", "Like removed.");
      } else {
        await apiFetch(`/api/blog/blogs/${post.slug}/like/`, {
          method: "POST",
          body: JSON.stringify({ like: "LIKE" }),
        });
        notify("success", "Post liked.");
      }
      await loadPosts();
    } catch (err) {
      // If DELETE returns 404 because backend didn't have a prior like row, try POST
      if (err.status === 404 && post.liked_by_me) {
        try {
          await apiFetch(`/api/blog/blogs/${post.slug}/like/`, {
            method: "POST",
            body: JSON.stringify({ like: "LIKE" }),
          });
          await loadPosts();
          return;
        } catch (retryErr) {
          notify("error", retryErr.message);
          return;
        }
      }
      notify("error", err.message);
    }
  };

  // Comment create & delete
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedSlug || !commentInput.trim()) return;
    if (!isAuthenticatedAndClear) {
      notify("error", "Sign in with an active, unblocked account to comment.");
      setActiveTab("auth");
      return;
    }

    try {
      if (demoMode) {
        const newComment = {
          id: Date.now(),
          user: currentUser.id,
          user_email: currentUser.email,
          user_name: currentUser.full_name || currentUser.email,
          content: commentInput.trim(),
          created_at: new Date().toISOString(),
        };
        setDemoCommentsBySlug((prev) => ({
          ...prev,
          [selectedSlug]: [newComment, ...(prev[selectedSlug] || [])],
        }));
        setDemoPosts((prev) =>
          prev.map((p) =>
            p.slug === selectedSlug ? { ...p, comment_count: (p.comment_count ?? 0) + 1 } : p
          )
        );
        setCommentInput("");
        notify("success", "Comment posted.");
        return;
      }

      await apiFetch(`/api/blog/blogs/${selectedSlug}/comments/`, {
        method: "POST",
        body: JSON.stringify({ content: commentInput.trim() }),
      });
      setCommentInput("");
      notify("success", "Comment added.");
      await Promise.all([loadComments(selectedSlug), loadPosts()]);
    } catch (err) {
      notify("error", err.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      if (demoMode) {
        setDemoCommentsBySlug((prev) => ({
          ...prev,
          [selectedSlug]: (prev[selectedSlug] || []).filter((c) => c.id !== commentId),
        }));
        setDemoPosts((prev) =>
          prev.map((p) =>
            p.slug === selectedSlug
              ? { ...p, comment_count: Math.max(0, (p.comment_count ?? 1) - 1) }
              : p
          )
        );
        notify("info", "Comment removed.");
        return;
      }

      await apiFetch(`/api/blog/comments/${commentId}/`, { method: "DELETE" });
      notify("info", "Comment deleted.");
      await Promise.all([loadComments(selectedSlug), loadPosts()]);
    } catch (err) {
      notify("error", err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-stone-900 selection:bg-amber-200 selection:text-stone-900">
      {/* Top Editorial Header */}
      <header className="sticky top-0 z-30 bg-[#f6f3ec]/95 backdrop-blur border-b border-stone-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-stone-900 text-[#f6f3ec] flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl font-bold tracking-tight text-stone-900">
                  The Daily Folio
                </span>
                <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-stone-200 text-stone-700">
                  DRF + JWT + RBAC
                </span>
              </div>
              <p className="text-xs text-stone-600">
                {demoMode
                  ? "Demo / Offline Preview Mode active"
                  : `Connected target: ${apiBase || DEFAULT_API_BASE}`}
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("feed")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                activeTab === "feed"
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Feed
            </button>

            {canAuthorPost && (
              <button
                type="button"
                onClick={startCreatePost}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                  activeTab === "studio"
                    ? "bg-stone-900 text-white"
                    : "text-stone-700 hover:bg-stone-200/70"
                }`}
              >
                <PenSquare className="w-4 h-4" />
                {editingPost ? "Edit Post" : "New Post"}
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab("admin")}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                  activeTab === "admin"
                    ? "bg-stone-900 text-white"
                    : "text-stone-700 hover:bg-stone-200/70"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Moderation
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab("auth")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                activeTab === "auth"
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:bg-stone-200/70"
              }`}
            >
              <User className="w-4 h-4" />
              {currentUser ? "Account" : "Sign In / OTP"}
            </button>

            {currentUser && (
              <button
                type="button"
                onClick={() => clearSession("Signed out of current session.")}
                className="p-2 rounded-lg text-stone-600 hover:text-rose-700 hover:bg-rose-50 transition"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </nav>
        </div>

        {/* Config Bar: Base URL + Demo Mode Toggle + Current Role */}
        <div className="border-t border-stone-200/90 bg-stone-100/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <Server className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <label htmlFor="api-base-input" className="font-medium text-stone-600 shrink-0">
                API Base URL:
              </label>
              <input
                id="api-base-input"
                type="url"
                value={apiBase}
                onChange={(e) => setApiBase(e.target.value)}
                disabled={demoMode}
                placeholder="http://localhost:8000"
                className="w-full sm:w-64 px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-800 font-mono text-xs disabled:opacity-60 focus:outline-none focus:border-stone-700"
              />
              <button
                type="button"
                onClick={() => loadPosts()}
                className="px-2.5 py-1 rounded border border-stone-300 bg-white hover:bg-stone-200 text-stone-800 font-medium inline-flex items-center gap-1 transition"
              >
                <RefreshCw className={`w-3 h-3 ${loadingPosts ? "animate-spin" : ""}`} />
                Reload
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = !demoMode;
                  setDemoMode(next);
                  notify(
                    "info",
                    next
                      ? "Switched to Demo Preview Mode (offline / no-CORS mock data)."
                      : `Switched to Live API (${apiBase || DEFAULT_API_BASE}).`
                  );
                }}
                className={`px-3 py-1 rounded-full font-medium inline-flex items-center gap-1.5 border transition ${
                  demoMode
                    ? "bg-amber-100 text-amber-950 border-amber-300"
                    : "bg-white text-stone-700 border-stone-300 hover:bg-stone-200"
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                {demoMode ? "Demo Mode: ON" : "Demo Mode: OFF"}
              </button>

              {currentUser ? (
                <div className="flex items-center gap-2">
                  <span className="text-stone-700 font-medium truncate max-w-[180px]">
                    {currentUser.email}
                  </span>
                  <RoleBadge role={currentUser.role} />
                  {currentUser.is_blocked && (
                    <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold">
                      BLOCKED
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-stone-500">Guest (Public Read)</span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Status / Error Banner */}
      {banner && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            role="status"
            className={`rounded-xl px-4 py-3 border flex items-start justify-between gap-3 text-sm ${
              banner.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : banner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-stone-100 border-stone-300 text-stone-800"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {banner.type === "error" ? (
                <AlertCircle className="w-4 h-4 mt-0.5 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-700 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ================= FEED TAB ================= */}
        {activeTab === "feed" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left / Main Feed Column */}
            <section className="lg:col-span-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-300 pb-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-widest text-stone-500">
                    Ranked &amp; Curated Stream
                  </p>
                  <h1 className="font-serif text-3xl font-bold text-stone-900 mt-0.5">
                    Editorial Dispatch
                  </h1>
                </div>
                <div className="w-full sm:w-64">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by title, author, badge..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-sm focus:outline-none focus:border-stone-800"
                  />
                </div>
              </div>

              {loadingPosts ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-40 rounded-2xl bg-white/70 border border-stone-200 animate-pulse p-6"
                    />
                  ))}
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="rounded-2xl bg-white border border-stone-200 p-10 text-center space-y-3">
                  <p className="font-serif text-xl text-stone-800">No stories match this view.</p>
                  <p className="text-sm text-stone-500">
                    Try clearing your search or toggle Demo Mode if your API is offline.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {filteredPosts.map((post) => {
                    const isSelected = post.slug === selectedSlug;
                    return (
                      <article
                        key={post.id || post.slug}
                        className={`rounded-2xl bg-white border transition p-6 ${
                          isSelected
                            ? "border-stone-900 ring-1 ring-stone-900 shadow-md"
                            : "border-stone-200/90 hover:border-stone-400 shadow-xs"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {post.badge && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                                <Award className="w-3.5 h-3.5" />
                                {post.badge}
                              </span>
                            )}
                            <span className="text-xs font-mono text-stone-500">
                              Rank #{post.rank ?? 0}
                            </span>
                          </div>
                          <span className="text-xs text-stone-500">
                            {formatDate(post.created_at)}
                          </span>
                        </div>

                        <h2
                          onClick={() => setSelectedSlug(post.slug)}
                          className="font-serif text-2xl font-bold text-stone-900 hover:text-amber-900 cursor-pointer transition leading-snug"
                        >
                          {post.title}
                        </h2>

                        {post.description && (
                          <p className="mt-2 text-stone-600 text-sm leading-relaxed">
                            {post.description}
                          </p>
                        )}

                        <div className="mt-4 pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-stone-600">
                            By{" "}
                            <span className="font-semibold text-stone-800">
                              {post.author_name || post.author_email || `Author #${post.author}`}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleLike(post)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition ${
                                post.liked_by_me
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                              }`}
                            >
                              <Heart
                                className={`w-3.5 h-3.5 ${
                                  post.liked_by_me ? "fill-rose-600 text-rose-600" : ""
                                }`}
                              />
                              {post.like_count ?? 0}
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedSlug(post.slug)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 bg-stone-50 text-stone-700 border border-stone-200 hover:bg-stone-100 transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              {post.comment_count ?? 0}
                            </button>

                            {canEditRankBadge && (
                              <button
                                type="button"
                                onClick={() => openRankBadgeEditor(post)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition"
                                title="Set Rank & Badge"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                Rank/Badge
                              </button>
                            )}

                            {canModifyPost(post) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditPost(post)}
                                  className="p-1.5 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition"
                                  title="Edit post"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post)}
                                  className="p-1.5 rounded-lg text-stone-600 hover:text-rose-700 hover:bg-rose-50 transition"
                                  title="Delete post"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedSlug(post.slug)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 bg-stone-900 text-white hover:bg-stone-800 transition"
                            >
                              Read
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Inline Editor Rank/Badge Form */}
                        {rankingSlug === post.slug && canEditRankBadge && (
                          <form
                            onSubmit={handleSaveRankBadge}
                            className="mt-4 p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3"
                          >
                            <div className="text-xs font-bold uppercase tracking-wider text-amber-950">
                              Editor Curation — Rank &amp; Badge
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-medium text-stone-700 mb-1">
                                  Rank Score
                                </label>
                                <input
                                  type="number"
                                  value={rankValue}
                                  onChange={(e) => setRankValue(e.target.value)}
                                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-stone-700 mb-1">
                                  Badge Label
                                </label>
                                <input
                                  type="text"
                                  value={badgeValue}
                                  onChange={(e) => setBadgeValue(e.target.value)}
                                  placeholder="e.g. Editor's Pick, Featured"
                                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-sm"
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setRankingSlug(null)}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:bg-stone-200/70"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-900 text-white hover:bg-amber-800"
                              >
                                Save Curation
                              </button>
                            </div>
                          </form>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right Column: Reader & Comments Drawer */}
            <aside className="lg:col-span-5 lg:sticky lg:top-28">
              <div className="rounded-2xl bg-white border border-stone-200 p-6 shadow-xs space-y-5">
                {selectedPost ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-stone-500">
                        Article &amp; Discussion
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedSlug(null)}
                        className="text-xs font-medium text-stone-500 hover:text-stone-900"
                      >
                        Close
                      </button>
                    </div>

                    <div>
                      <h3 className="font-serif text-2xl font-bold text-stone-900 leading-snug">
                        {selectedPost.title}
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        {selectedPost.author_name || selectedPost.author_email} •{" "}
                        {formatDate(selectedPost.created_at)}
                      </p>
                    </div>

                    <div className="text-sm text-stone-700 leading-relaxed whitespace-pre-line border-y border-stone-100 py-4 max-h-72 overflow-y-auto">
                      {selectedPost.content}
                    </div>

                    {/* Comments Section */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Comments ({comments.length})
                      </h4>

                      <form onSubmit={handleAddComment} className="space-y-2">
                        <textarea
                          rows={2}
                          value={commentInput}
                          onChange={(e) => setCommentInput(e.target.value)}
                          placeholder={
                            isAuthenticatedAndClear
                              ? "Write a thoughtful comment..."
                              : "Sign in with an active account to post a comment..."
                          }
                          disabled={!isAuthenticatedAndClear}
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-stone-800 disabled:bg-stone-100"
                        />
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={!isAuthenticatedAndClear || !commentInput.trim()}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40 inline-flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Post Comment
                          </button>
                        </div>
                      </form>

                      {loadingComments ? (
                        <p className="text-xs text-stone-500">Loading comments...</p>
                      ) : comments.length === 0 ? (
                        <p className="text-xs text-stone-500">No comments yet.</p>
                      ) : (
                        <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
                          {comments.map((c) => (
                            <li
                              key={c.id}
                              className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-stone-800">
                                  {c.user_name || c.user_email || `User #${c.user}`}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] text-stone-400">
                                    {formatDate(c.created_at)}
                                  </span>
                                  {canDeleteComment(c) && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(c.id)}
                                      className="text-stone-400 hover:text-rose-600"
                                      title="Delete comment"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-stone-700 leading-relaxed">{c.content}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <BookOpen className="w-8 h-8 mx-auto text-stone-400" />
                    <h3 className="font-serif text-lg font-bold text-stone-800">
                      Select a story to read
                    </h3>
                    <p className="text-xs text-stone-500 max-w-xs mx-auto">
                      Click any post title or &ldquo;Read&rdquo; button to inspect full text, like or
                      unlike, and join the comment thread.
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* ================= AUTHOR STUDIO TAB ================= */}
        {activeTab === "studio" && (
          <section className="max-w-3xl mx-auto">
            <div className="rounded-2xl bg-white border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-stone-500">
                    AUTHOR &amp; ADMIN WORKSPACE
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-stone-900">
                    {editingPost ? "Edit Blog Post" : "Publish a New Blog Post"}
                  </h2>
                </div>
                <RoleBadge role={userRole} />
              </div>

              {!canAuthorPost ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-5 text-sm text-amber-950 space-y-2">
                  <p className="font-semibold">Author or Admin role required</p>
                  <p>
                    Your current account cannot create or edit posts. Switch to an{" "}
                    <span className="font-mono">AUTHOR</span> or{" "}
                    <span className="font-mono">ADMIN</span> account on the Account tab.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSavePost} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Compelling headline..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                      Summary / Description
                    </label>
                    <input
                      type="text"
                      value={postDescription}
                      onChange={(e) => setPostDescription(e.target.value)}
                      placeholder="Short deck or subtitle..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                      Body Content
                    </label>
                    <textarea
                      rows={9}
                      required
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      placeholder="Write your article..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm leading-relaxed focus:outline-none focus:border-stone-900"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("feed")}
                      className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingPost}
                      className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 inline-flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      {submittingPost
                        ? "Saving..."
                        : editingPost
                        ? "Save Changes"
                        : "Publish Post"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        )}

        {/* ================= ADMIN MODERATION TAB ================= */}
        {activeTab === "admin" && (
          <section className="max-w-4xl mx-auto space-y-6">
            <div className="rounded-2xl bg-white border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-stone-500">
                    ADMINISTRATION
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-stone-900">
                    User Account Block / Unblock
                  </h2>
                </div>
                <RoleBadge role={userRole} />
              </div>

              {!isAdmin ? (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-5 text-sm text-rose-900">
                  Only active, unblocked <span className="font-mono">ADMIN</span> users can block or
                  unblock accounts.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="w-44">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
                        Target User ID
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={adminUserIdInput}
                        onChange={(e) => setAdminUserIdInput(e.target.value)}
                        placeholder="e.g. 1"
                        className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={() => handleModerationAction(adminUserIdInput, "block")}
                      className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-700 text-white hover:bg-rose-800 inline-flex items-center gap-1.5"
                    >
                      <UserX className="w-4 h-4" />
                      Block User
                    </button>
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={() => handleModerationAction(adminUserIdInput, "unblock")}
                      className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-4 h-4" />
                      Unblock User
                    </button>
                  </div>

                  {demoMode && (
                    <div className="pt-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                        Demo Directory
                      </p>
                      <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
                        {demoUsers.map((u) => (
                          <div
                            key={u.id}
                            className="p-3.5 bg-stone-50/50 flex flex-wrap items-center justify-between gap-3 text-sm"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs text-stone-500">#{u.id}</span>
                              <div>
                                <div className="font-semibold text-stone-900">{u.email}</div>
                                <div className="text-xs text-stone-500">{u.full_name}</div>
                              </div>
                              <RoleBadge role={u.role} />
                              {u.is_blocked ? (
                                <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800">
                                  Blocked
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">
                                  Active
                                </span>
                              )}
                            </div>

                            {u.id !== currentUser?.id && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleModerationAction(u.id, "block")}
                                  className="px-3 py-1 rounded-lg text-xs font-semibold border border-rose-200 text-rose-800 bg-rose-50 hover:bg-rose-100"
                                >
                                  Block
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleModerationAction(u.id, "unblock")}
                                  className="px-3 py-1 rounded-lg text-xs font-semibold border border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                                >
                                  Unblock
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* ================= AUTH & PROFILE TAB ================= */}
        {activeTab === "auth" && (
          <section className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Auth Card */}
            <div className="md:col-span-7 rounded-2xl bg-white border border-stone-200 p-6 sm:p-7 shadow-xs space-y-5">
              <div className="flex flex-wrap gap-1.5 border-b border-stone-200 pb-3">
                {[
                  { id: "login", label: "Password Login" },
                  { id: "register", label: "Register + OTP" },
                  { id: "otp-login", label: "OTP Login" },
                  { id: "reset", label: "Password Reset" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAuthSubTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      authSubTab === tab.id
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 1. Password Login */}
              {authSubTab === "login" && (
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <h3 className="font-serif text-xl font-bold text-stone-900">Sign In</h3>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    {authLoading ? "Signing in..." : "Sign In with Password"}
                  </button>
                </form>
              )}

              {/* 2. Register + Verify OTP */}
              {authSubTab === "register" && (
                <div className="space-y-5">
                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                    <h3 className="font-serif text-xl font-bold text-stone-900">
                      Create Account &amp; Request OTP
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="writer@example.com"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          placeholder="Full name"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Password (min 8 chars)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Role
                        </label>
                        <select
                          value={regRole}
                          onChange={(e) => setRegRole(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                        >
                          <option value="READER">READER</option>
                          <option value="AUTHOR">AUTHOR</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2.5 rounded-xl text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      {authLoading ? "Sending OTP..." : "Register & Send OTP"}
                    </button>
                  </form>

                  <form
                    onSubmit={handleVerifyRegistrationOtp}
                    className="pt-4 border-t border-stone-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                        Step 2: Verify Registration OTP
                      </span>
                      {regOtpSent && (
                        <span className="text-xs text-emerald-700 font-semibold">OTP Sent</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={regOtp}
                        onChange={(e) => setRegOtp(e.target.value)}
                        placeholder="6-digit OTP"
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm font-mono"
                      />
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-800 text-white hover:bg-emerald-900"
                      >
                        Verify &amp; Activate
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* 3. OTP Login */}
              {authSubTab === "otp-login" && (
                <div className="space-y-5">
                  <form onSubmit={handleRequestLoginOtp} className="space-y-3">
                    <h3 className="font-serif text-xl font-bold text-stone-900">
                      Passwordless OTP Sign In
                    </h3>
                    <label className="block text-xs font-semibold text-stone-700">Email</label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={otpLoginEmail}
                        onChange={(e) => setOtpLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 rounded-xl text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800"
                      >
                        Send OTP
                      </button>
                    </div>
                    {loginOtpSent && (
                      <p className="text-xs text-emerald-700">
                        OTP dispatched. Enter it below to complete login.
                      </p>
                    )}
                  </form>

                  <form
                    onSubmit={handleVerifyLoginOtp}
                    className="pt-4 border-t border-stone-200 space-y-3"
                  >
                    <label className="block text-xs font-semibold text-stone-700">Login OTP</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={otpLoginCode}
                        onChange={(e) => setOtpLoginCode(e.target.value)}
                        placeholder="6-digit OTP"
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm font-mono"
                      />
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-800 text-white hover:bg-emerald-900"
                      >
                        Verify OTP
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* 4. Password Reset */}
              {authSubTab === "reset" && (
                <div className="space-y-5">
                  <form onSubmit={handleRequestPasswordReset} className="space-y-3">
                    <h3 className="font-serif text-xl font-bold text-stone-900">
                      Reset Password via OTP
                    </h3>
                    <label className="block text-xs font-semibold text-stone-700">
                      Account Email
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 rounded-xl text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800"
                      >
                        Request Reset OTP
                      </button>
                    </div>
                    {resetOtpSent && (
                      <p className="text-xs text-emerald-700">
                        Reset OTP sent. Enter OTP and your new password below.
                      </p>
                    )}
                  </form>

                  <form
                    onSubmit={handleVerifyPasswordReset}
                    className="pt-4 border-t border-stone-200 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Reset OTP
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={resetOtp}
                          onChange={(e) => setResetOtp(e.target.value)}
                          placeholder="6-digit OTP"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          New Password (min 8)
                        </label>
                        <input
                          type="password"
                          minLength={8}
                          required
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2.5 rounded-xl text-sm font-semibold bg-emerald-800 text-white hover:bg-emerald-900 inline-flex items-center justify-center gap-1.5"
                    >
                      <KeyRound className="w-4 h-4" />
                      Confirm New Password
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Right Column: Current Profile + Quick Demo Personas */}
            <div className="md:col-span-5 space-y-6">
              {currentUser && (
                <div className="rounded-2xl bg-white border border-stone-200 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-bold text-stone-900">
                      Current Profile (/me)
                    </h3>
                    <RoleBadge role={currentUser.role} />
                  </div>
                  <div className="text-xs space-y-1 text-stone-600">
                    <div>
                      <span className="font-semibold text-stone-800">Email:</span>{" "}
                      {currentUser.email}
                    </div>
                    <div>
                      <span className="font-semibold text-stone-800">Status:</span>{" "}
                      {currentUser.is_blocked
                        ? "Blocked"
                        : currentUser.is_active === false
                        ? "Inactive"
                        : "Active"}
                    </div>
                  </div>
                  <form onSubmit={handleUpdateProfile} className="space-y-3 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2 rounded-xl text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800"
                    >
                      Update Profile
                    </button>
                  </form>
                </div>
              )}

              <div className="rounded-2xl bg-stone-100 border border-stone-300 p-6 space-y-3">
                <h3 className="font-serif text-lg font-bold text-stone-900">
                  Demo Mode Role Switcher
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Test <span className="font-mono">READER</span>,{" "}
                  <span className="font-mono">AUTHOR</span>,{" "}
                  <span className="font-mono">EDITOR</span>, and{" "}
                  <span className="font-mono">ADMIN</span> permissions immediately in offline/demo
                  preview mode.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {demoUsers.map((du) => (
                    <button
                      key={du.id}
                      type="button"
                      onClick={() => handleDemoQuickLogin(du)}
                      className="p-2.5 rounded-xl bg-white border border-stone-300 hover:border-stone-800 text-left transition flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-900 truncate">
                          {du.full_name}
                        </div>
                        <div className="text-[11px] text-stone-500 truncate">{du.email}</div>
                      </div>
                      <RoleBadge role={du.role} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}