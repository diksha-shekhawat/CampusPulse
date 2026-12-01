// ==============================================================================
// Dashboard Component (client/src/components/Dashboard.jsx)
// ==============================================================================
// Implements the 3-column Campus Pulse Dashboard shell matching the JKLU design:
// - Left Sidebar: Branding + Role-aware navigation (Discover, Profile, Following,
//   Clubs & Societies, Saved Posts, or Organisation Studio)
// - Top Bar: Live search filter, Upcoming Events notifications, Profile & Logout
// - Center Column: Welcome Banner + Role content (Feed / Clubs / Profile / Org Studio)
// - Right Column: Real-time Upcoming Events & Clubs & Societies widgets
// All data is fetched live from the backend API (zero hardcoded demo data).

import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../config/api";
import PostCard from "./PostCard";

/**
 * Renders the sidebar SVG icon matching a navigation item key.
 */
function SidebarIcon({ name }) {
  switch (name) {
    case "discover":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "profile":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "following":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "clubs":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case "saved":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
        </svg>
      );
    case "studio":
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
  }
}

/**
 * Left navigation rail displaying JKLU branding, role-aware tabs, and campus tagline.
 */
function DashboardSidebar({ navItems, activeTab, onSelectTab }) {
  return (
    <aside className="cp-sidebar" aria-label="Dashboard Navigation">
      <div className="cp-sidebar-brand">
        <Link to="/" className="cp-sidebar-logo-link">
          <img src="/JKLU_Logo.png" alt="JK Lakshmipat University, Jaipur" className="cp-sidebar-logo" />
        </Link>
        <h2 className="cp-sidebar-title">Campus Pulse</h2>
        <p className="cp-sidebar-tagline">Connect • Interact • Belong</p>
      </div>

      <nav className="cp-sidebar-nav">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`cp-nav-item ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="cp-nav-icon">
                <SidebarIcon name={item.icon} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="cp-sidebar-footer">
        <div className="cp-sidebar-campus-art" aria-hidden="true" />
        <p className="cp-sidebar-footer-quote">Together, Stronger at JKLU ♡</p>
      </div>
    </aside>
  );
}

/**
 * Top utility bar with live search input, upcoming events notification popover,
 * and authenticated user dropdown menu.
 */
function DashboardTopbar({
  searchQuery,
  onSearchChange,
  upcomingEvents,
  user,
  role,
  onSelectProfile,
  onLogout
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const initials = (user?.name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <header className="cp-topbar">
      <div className="cp-search-wrap">
        <svg className="cp-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="cp-search-input"
          placeholder="Search posts, clubs, events..."
          aria-label="Search posts, clubs, events"
        />
      </div>

      <div className="cp-topbar-actions">
        {/* Notifications Bell */}
        <div className="cp-popover-wrap">
          <button
            type="button"
            className="cp-icon-btn"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowUserMenu(false);
            }}
            aria-label="Upcoming event notifications"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            {upcomingEvents.length > 0 && <span className="cp-notif-dot" />}
          </button>

          {showNotifications && (
            <div className="cp-dropdown-card cp-notif-dropdown">
              <div className="cp-dropdown-head">Upcoming Events</div>
              {upcomingEvents.length === 0 ? (
                <p className="cp-dropdown-empty">No upcoming events right now.</p>
              ) : (
                <ul className="cp-notif-list">
                  {upcomingEvents.slice(0, 4).map((evt) => (
                    <li key={evt._id} className="cp-notif-item">
                      <strong>{evt.event?.title}</strong>
                      <span>
                        {evt.event?.venue} •{" "}
                        {new Date(evt.event?.startAt).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric"
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* User Avatar Menu */}
        <div className="cp-popover-wrap">
          <button
            type="button"
            className="cp-user-chip"
            onClick={() => {
              setShowUserMenu((prev) => !prev);
              setShowNotifications(false);
            }}
            aria-label="Account menu"
          >
            <span className="cp-user-avatar">{initials}</span>
            <svg className="cp-chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {showUserMenu && (
            <div className="cp-dropdown-card cp-user-dropdown">
              <div className="cp-user-dropdown-info">
                <strong>{user?.name}</strong>
                <span>{role.toUpperCase()}</span>
              </div>
              <button
                type="button"
                className="cp-dropdown-item"
                onClick={() => {
                  setShowUserMenu(false);
                  onSelectProfile();
                }}
              >
                View Profile
              </button>
              <button
                type="button"
                className="cp-dropdown-item danger"
                onClick={() => {
                  setShowUserMenu(false);
                  onLogout();
                }}
              >
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * Hero welcome banner rendered above the main 2-column workspace.
 */
function WelcomeBanner() {
  return (
    <section className="cp-welcome-banner" aria-label="Welcome to JKLU Campus Pulse">
      <div className="cp-welcome-overlay" aria-hidden="true" />
      <div className="cp-welcome-content">
        <p className="cp-welcome-eyebrow">Welcome to</p>
        <h1 className="cp-welcome-title">
          <span className="landing-title-navy">JKLU – </span>
          <span className="landing-title-bright">Campus Pulse</span>
        </h1>
        <p className="cp-welcome-sub">Connect • Interact • Belong</p>
      </div>
    </section>
  );
}

/**
 * Right-hand highlight rail showing upcoming campus events and followed/top clubs.
 */
function RightSidebar({ upcomingEvents, loadingEvents, clubs, loadingClubs, onViewEvents, onViewClubs }) {
  // Prefer followed clubs in the mini-grid; fall back to all clubs when none are followed
  const orderedClubs = useMemo(() => {
    const followed = clubs.filter((c) => c.isFollowing);
    return (followed.length > 0 ? followed : clubs).slice(0, 4);
  }, [clubs]);

  return (
    <aside className="cp-right-rail" aria-label="Campus Highlights">
      {/* Upcoming Events Card */}
      <div className="cp-widget-card">
        <div className="cp-widget-head">
          <div className="cp-widget-title-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <h3>Upcoming Events</h3>
          </div>
          <button type="button" onClick={onViewEvents} className="cp-widget-link">
            View All →
          </button>
        </div>

        {loadingEvents ? (
          <p className="cp-widget-empty">Loading schedule...</p>
        ) : upcomingEvents.length === 0 ? (
          <p className="cp-widget-empty">No upcoming events scheduled right now.</p>
        ) : (
          <div className="cp-upcoming-list">
            {upcomingEvents.slice(0, 3).map((evt) => {
              const startDate = new Date(evt.event?.startAt);
              const monthLabel = startDate
                .toLocaleDateString("en-IN", { month: "short" })
                .toUpperCase();
              const dayLabel = startDate.getDate();
              const timeLabel = startDate.toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit"
              });

              return (
                <div key={evt._id} className="cp-upcoming-item">
                  <div className="cp-date-badge">
                    <span className="cp-date-month">{monthLabel}</span>
                    <span className="cp-date-day">{dayLabel}</span>
                  </div>
                  <div className="cp-upcoming-info">
                    <h4>{evt.event?.title}</h4>
                    <p>
                      {evt.event?.venue} • {timeLabel}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Clubs & Societies Card */}
      <div className="cp-widget-card">
        <div className="cp-widget-head">
          <h3>Your Clubs &amp; Societies</h3>
          <button type="button" onClick={onViewClubs} className="cp-widget-link">
            View All →
          </button>
        </div>

        {loadingClubs ? (
          <p className="cp-widget-empty">Loading clubs...</p>
        ) : orderedClubs.length === 0 ? (
          <p className="cp-widget-empty">No clubs available yet.</p>
        ) : (
          <div className="cp-clubs-mini-grid">
            {orderedClubs.map((club) => (
              <button
                key={club._id}
                type="button"
                onClick={onViewClubs}
                className="cp-club-mini-item"
                title={club.name}
              >
                <span className="cp-club-mini-circle">
                  {club.imageUrl ? (
                    <img src={club.imageUrl} alt={club.name} />
                  ) : (
                    club.name?.charAt(0).toUpperCase() || "C"
                  )}
                </span>
                <span className="cp-club-mini-name">{club.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Campus Brand Footer Card */}
      <div className="cp-widget-card cp-engage-card">
        <p className="cp-engage-text">Be Active. Engage. Grow.</p>
      </div>
    </aside>
  );
}

/**
 * Account overview tab tailored to the logged-in student, organisation, or admin.
 */
function ProfileView({ user, role, onLogout }) {
  return (
    <div className="cp-post-card">
      <div className="cp-profile-head">
        <div>
          <h3 className="cp-section-heading">Hello, {user.name}</h3>
          <p className="cp-post-meta">Campus Pulse {role} account</p>
        </div>
        <span className={`badge ${role === "admin" ? "badge-admin" : role === "organisation" ? "badge-org" : "badge-success"}`}>
          {role.toUpperCase()}
        </span>
      </div>

      {role === "student" && (
        <div className="cp-profile-details">
          <p><strong>Course:</strong> {user.course}</p>
          <p><strong>Batch:</strong> {user.enrollmentYear} – {user.passingOutYear}</p>
          <p><strong>Email:</strong> {user.email}</p>
        </div>
      )}

      {role === "organisation" && (
        <div className="cp-profile-details">
          <p><strong>Organisation ID:</strong> {user.organisationId}</p>
          <p><strong>Category:</strong> {user.category}</p>
          <p><strong>Description:</strong> {user.description || "No description set yet."}</p>
          {user.mustChangePassword && (
            <p style={{ color: "#b45309", marginTop: "0.5rem" }}>
              Notice: You are using a temporary password. Please change it when ready.
            </p>
          )}
        </div>
      )}

      {role === "admin" && (
        <div className="cp-profile-details">
          <p><strong>Email:</strong> {user.email}</p>
          <p>Full access to onboard organisations and moderate campus posts.</p>
        </div>
      )}

      <div style={{ marginTop: "1.25rem" }}>
        <button type="button" onClick={onLogout} className="btn btn-outline">
          Log Out
        </button>
      </div>
    </div>
  );
}

/**
 * Directory of all active campus clubs and societies with follow/unfollow controls.
 */
function ClubsDirectoryView({ clubs, loadingClubs, cardAlerts, onToggleFollow, canFollow }) {
  return (
    <div className="cp-feed-stack">
      <div className="cp-post-card">
        <h3 className="cp-section-heading">Campus Clubs &amp; Student Societies</h3>
        <p className="cp-post-meta" style={{ marginTop: "0.25rem" }}>
          Follow student clubs to receive their official announcements and event invitations in your Following Feed.
        </p>
      </div>

      {loadingClubs ? (
        <div className="cp-post-card">
          <p className="cp-widget-empty">Loading campus clubs...</p>
        </div>
      ) : clubs.length === 0 ? (
        <div className="cp-post-card">
          <p className="cp-widget-empty">No clubs or societies found.</p>
        </div>
      ) : (
        <div className="cp-clubs-grid">
          {clubs.map((club) => (
            <div key={club._id} className="cp-post-card cp-club-card">
              <div>
                <div className="cp-club-card-top">
                  <span className="badge badge-org">{club.category || "Club"}</span>
                  <span className="cp-post-meta">{club.followersCount || 0} followers</span>
                </div>
                <h4 className="cp-club-card-title">{club.name}</h4>
                <p className="cp-club-card-desc">
                  {club.description || "Official university student organisation."}
                </p>
              </div>

              {cardAlerts[club._id] && (
                <div className={`cp-inline-alert ${cardAlerts[club._id].type === "success" ? "success" : "error"}`}>
                  {cardAlerts[club._id].message}
                </div>
              )}

              {canFollow && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(club._id, club.isFollowing)}
                  className={`btn-follow ${club.isFollowing ? "btn-follow-active" : "btn-follow-inactive"}`}
                  style={{ width: "100%", marginTop: "0.75rem" }}
                >
                  {club.isFollowing ? "Following ✓ (Click to unfollow)" : "+ Follow Club"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Main authenticated dashboard coordinating feeds, club directory, profile,
 * and Organisation Studio with per-card inline alerts and live search filtering.
 */
export default function Dashboard({ OrganisationStudio }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const defaultTab = role === "organisation" ? "studio" : role === "admin" ? "profile" : "discover";
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [searchQuery, setSearchQuery] = useState("");
  // Cache each feed tab separately so switching tabs renders immediately while refreshing
  const [feedCache, setFeedCache] = useState({ discover: null, following: null, saved: null });
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [clubs, setClubs] = useState([]);
  const [loadingClubs, setLoadingClubs] = useState(true);
  const [cardAlerts, setCardAlerts] = useState({});

  // Reset active tab if the logged-in role changes
  useEffect(() => {
    setActiveTab(role === "organisation" ? "studio" : role === "admin" ? "profile" : "discover");
  }, [role]);

  // Display a temporary inline alert scoped to a single post or club card (auto-clears after 4s)
  const setCardAlert = (id, alertObj) => {
    setCardAlerts((prev) => ({ ...prev, [id]: alertObj }));
    setTimeout(() => {
      setCardAlerts((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }, 4000);
  };

  // Fetch Today & Tomorrow upcoming events for the right rail and notification popover
  const fetchUpcomingEvents = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/upcoming-events`, {
        credentials: "include"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUpcomingEvents(data.data);
      }
    } catch (err) {
      console.error("Failed to load upcoming events:", err);
    } finally {
      setLoadingEvents(false);
    }
  };

  // Fetch posts for a specific feed tab ('discover', 'following', or 'saved')
  const fetchFeed = async (tab) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/feed?tab=${tab}`, {
        credentials: "include"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedCache((prev) => ({ ...prev, [tab]: data.data }));
      }
    } catch (err) {
      console.error(`Failed to load ${tab} feed:`, err);
    }
  };

  // Fetch active campus organisations along with follower counts and follow state
  const fetchClubs = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/organisations`, {
        credentials: "include"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setClubs(data.data);
      }
    } catch (err) {
      console.error("Failed to load clubs:", err);
    } finally {
      setLoadingClubs(false);
    }
  };

  // Prefetch feeds, upcoming events, and clubs in parallel on mount for instant tab switches
  useEffect(() => {
    if (!user) return;
    fetchUpcomingEvents();
    fetchClubs();
    fetchFeed("discover");
    if (role === "student") {
      fetchFeed("following");
      fetchFeed("saved");
    }
  }, [user, role]);

  // Silently refresh the active tab in background if needed
  useEffect(() => {
    if (!user) return;
    if (activeTab === "discover" || activeTab === "following" || activeTab === "saved") {
      fetchFeed(activeTab);
    } else if (activeTab === "clubs") {
      fetchClubs();
    }
  }, [activeTab, user]);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  // Submit a student's vote on a poll option and refresh the active feed
  const handleVote = async (postId, optionId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${postId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ optionId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to submit vote.");
      setCardAlert(postId, { type: "success", message: "Vote recorded successfully!" });
      fetchFeed(activeTab);
    } catch (err) {
      setCardAlert(postId, { type: "error", message: err.message });
    }
  };

  // Toggle RSVP registration for an event and refresh both feed and upcoming spotlight
  const handleRegisterEvent = async (postId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${postId}/register`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Registration action failed.");
      setCardAlert(postId, { type: "success", message: data.message });
      fetchFeed(activeTab);
      fetchUpcomingEvents();
    } catch (err) {
      setCardAlert(postId, { type: "error", message: err.message });
    }
  };

  const handleToggleFollow = async (orgId, isCurrentlyFollowing) => {
    // Optimistic update for instant UI feedback
    setClubs((prev) =>
      prev.map((c) =>
        c._id === orgId
          ? {
              ...c,
              isFollowing: !isCurrentlyFollowing,
              followersCount: Math.max(0, (c.followersCount || 0) + (isCurrentlyFollowing ? -1 : 1))
            }
          : c
      )
    );

    try {
      const res = await fetch(`${API_BASE_URL}/api/organisations/${orgId}/follow`, {
        method: isCurrentlyFollowing ? "DELETE" : "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Follow action failed.");
      setCardAlert(orgId, { type: "success", message: data.message });
      fetchClubs();
      fetchFeed("following");
    } catch (err) {
      // Revert optimistic update on failure
      setClubs((prev) =>
        prev.map((c) =>
          c._id === orgId
            ? {
                ...c,
                isFollowing: isCurrentlyFollowing,
                followersCount: Math.max(0, (c.followersCount || 0) + (isCurrentlyFollowing ? 1 : -1))
              }
            : c
        )
      );
      setCardAlert(orgId, { type: "error", message: err.message });
    }
  };

  // Patch a post in-place across all cached feed tabs after like/save mutations
  const updatePostAcrossFeeds = (postId, updater) => {
    setFeedCache((prev) => {
      const next = { ...prev };
      for (const tabKey of ["discover", "following", "saved"]) {
        if (Array.isArray(next[tabKey])) {
          next[tabKey] = next[tabKey].map((p) => (p._id === postId ? updater(p) : p));
        }
      }
      return next;
    });
  };

  const handleToggleLike = async (postId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${postId}/like`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to update like.");
      updatePostAcrossFeeds(postId, (p) => ({
        ...p,
        isLiked: data.isLiked,
        likesCount: data.likesCount
      }));
    } catch (err) {
      setCardAlert(postId, { type: "error", message: err.message });
    }
  };

  const handleToggleSave = async (postId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${postId}/save`, {
        method: "POST",
        credentials: "include"
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to update bookmark.");
      setCardAlert(postId, { type: "success", message: data.message });
      updatePostAcrossFeeds(postId, (p) => ({ ...p, isSaved: data.isSaved }));
      if (!data.isSaved) {
        setFeedCache((prev) => ({
          ...prev,
          saved: Array.isArray(prev.saved) ? prev.saved.filter((p) => p._id !== postId) : prev.saved
        }));
      } else {
        fetchFeed("saved");
      }
    } catch (err) {
      setCardAlert(postId, { type: "error", message: err.message });
    }
  };

  // Client-side search filtering across posts, clubs, and upcoming events
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const activeFeedPosts = feedCache[activeTab];
  const loadingPosts = activeFeedPosts === null;

  const filteredPosts = useMemo(() => {
    if (!Array.isArray(activeFeedPosts)) return [];
    if (!normalizedQuery) return activeFeedPosts;
    return activeFeedPosts.filter((post) => {
      const haystack = [
        post.organisationId?.name,
        post.organisationId?.category,
        post.caption,
        post.poll?.question,
        post.event?.title,
        post.event?.venue
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeFeedPosts, normalizedQuery]);

  const filteredClubs = useMemo(() => {
    if (!normalizedQuery) return clubs;
    return clubs.filter((club) =>
      [club.name, club.category, club.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [clubs, normalizedQuery]);

  const filteredUpcoming = useMemo(() => {
    if (!normalizedQuery) return upcomingEvents;
    return upcomingEvents.filter((evt) =>
      [evt.event?.title, evt.event?.venue, evt.organisationId?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [upcomingEvents, normalizedQuery]);

  if (!user) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: "center" }}>
          <p>Please log in to view your dashboard.</p>
          <Link to="/student/login" className="btn btn-primary" style={{ marginTop: "1rem" }}>
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const navItems =
    role === "student"
      ? [
          { id: "discover", label: "Discover Feed", icon: "discover" },
          { id: "profile", label: "Profile", icon: "profile" },
          { id: "following", label: "Following Feed", icon: "following" },
          { id: "clubs", label: "Clubs & Societies", icon: "clubs" },
          { id: "saved", label: "Saved Posts", icon: "saved" }
        ]
      : role === "organisation"
      ? [
          { id: "studio", label: "Publish & My Posts", icon: "studio" },
          { id: "discover", label: "Discover Feed", icon: "discover" },
          { id: "clubs", label: "Clubs & Societies", icon: "clubs" },
          { id: "profile", label: "Profile", icon: "profile" }
        ]
      : [
          { id: "profile", label: "Admin Overview", icon: "profile" },
          { id: "discover", label: "Discover Feed", icon: "discover" },
          { id: "clubs", label: "Clubs & Societies", icon: "clubs" }
        ];

  const isFeedTab = activeTab === "discover" || activeTab === "following" || activeTab === "saved";

  return (
    <div className="cp-dashboard-shell">
      <DashboardSidebar navItems={navItems} activeTab={activeTab} onSelectTab={setActiveTab} />

      <div className="cp-main-area">
        <DashboardTopbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          upcomingEvents={upcomingEvents}
          user={user}
          role={role}
          onSelectProfile={() => setActiveTab("profile")}
          onLogout={handleLogout}
        />

        <div className="cp-workspace">
          <WelcomeBanner />

          <div className="cp-content-grid">
            {/* Center Column */}
            <div className="cp-center-col">
              {activeTab === "studio" && role === "organisation" && OrganisationStudio && (
                <OrganisationStudio />
              )}

              {activeTab === "profile" && (
                <ProfileView user={user} role={role} onLogout={handleLogout} />
              )}

              {activeTab === "clubs" && (
                <ClubsDirectoryView
                  clubs={filteredClubs}
                  loadingClubs={loadingClubs}
                  cardAlerts={cardAlerts}
                  onToggleFollow={handleToggleFollow}
                  canFollow={role === "student"}
                />
              )}

              {isFeedTab && (
                <div className="cp-feed-stack">
                  {loadingPosts ? (
                    <div className="cp-post-card">
                      <p className="cp-widget-empty">Loading campus updates...</p>
                    </div>
                  ) : filteredPosts.length === 0 ? (
                    <div className="cp-post-card cp-empty-state">
                      <h4>
                        {normalizedQuery
                          ? "No matching posts found"
                          : activeTab === "following"
                          ? "Your Following Feed is Empty"
                          : activeTab === "saved"
                          ? "No Bookmarked Posts Yet"
                          : "No Posts on Campus Yet"}
                      </h4>
                      <p>
                        {normalizedQuery
                          ? `No results matched "${searchQuery}". Try another keyword.`
                          : activeTab === "following"
                          ? "Follow clubs in Clubs & Societies to see their posts here."
                          : activeTab === "saved"
                          ? "Click the bookmark icon on any post to save it here."
                          : "Campus organisations haven't published any posts yet."}
                      </p>
                      {!normalizedQuery && activeTab === "following" && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("clubs")}
                          className="btn btn-primary"
                          style={{ marginTop: "1rem" }}
                        >
                          Explore Clubs →
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredPosts.map((post) => (
                      <PostCard
                        key={post._id}
                        post={post}
                        cardAlert={cardAlerts[post._id]}
                        onVote={handleVote}
                        onRegisterEvent={handleRegisterEvent}
                        onToggleLike={handleToggleLike}
                        onToggleSave={handleToggleSave}
                        readOnlyInteractions={role !== "student"}
                      />
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar */}
            <RightSidebar
              upcomingEvents={filteredUpcoming}
              loadingEvents={loadingEvents}
              clubs={clubs}
              loadingClubs={loadingClubs}
              onViewEvents={() => setActiveTab("discover")}
              onViewClubs={() => setActiveTab("clubs")}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
