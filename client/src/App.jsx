// ==============================================================================
// Main Application Component (client/src/App.jsx)
// ==============================================================================
// Combines React Router and AuthContext to provide working authentication flows:
// - Student Registration & Login (validates @jklu.edu.in)
// - Organisation Login
// - Admin Login
// - Authenticated User Dashboard & Logout

import { useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { API_BASE_URL } from "./config/api";
import { LoginPage, RegisterPage, ForgotPasswordPage, AuthBrandHeader, LoginButtonIcon } from "./components/AuthPages";
import Dashboard from "./components/Dashboard";

// ------------------------------------------------------------------------------
// Top Navigation Bar
// ------------------------------------------------------------------------------
function Navigation() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        🎓 <span>Campus Pulse</span>
      </Link>

      <ul className="navbar-links" style={{ alignItems: "center" }}>
        <li>
          <NavLink to="/" end>Home</NavLink>
        </li>

        {!isAuthenticated ? (
          <>
            <li>
              <NavLink to="/student/login">Student</NavLink>
            </li>
            <li>
              <NavLink to="/organisation/login">Organisation</NavLink>
            </li>
            <li>
              <NavLink to="/admin/login">Admin</NavLink>
            </li>
          </>
        ) : (
          <>
            <li>
              <NavLink to="/dashboard">Dashboard</NavLink>
            </li>
            <li style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span className={`badge ${role === "admin" ? "badge-admin" : role === "organisation" ? "badge-org" : ""}`}>
                {role.toUpperCase()}
              </span>
              <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                {user.name}
              </span>
            </li>
            <li>
              <button
                onClick={handleLogout}
                className="btn btn-outline"
                style={{ padding: "0.3rem 0.75rem", fontSize: "0.85rem" }}
              >
                Log Out
              </button>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}

// ------------------------------------------------------------------------------
// Home Page (Full-Screen Landing Page)
// ------------------------------------------------------------------------------
/**
 * Full-screen landing hero page linking directly to role login or dashboard.
 */
function HomePage() {
  const { isAuthenticated } = useAuth();
  const loginTarget = isAuthenticated ? "/dashboard" : "/student/login";

  return (
    <section className="landing-hero" aria-label="JKLU – Campus Pulse Landing Page">
      <div className="landing-overlay" aria-hidden="true" />

      <AuthBrandHeader
        className="landing-header"
        rightContent={
          <Link to={loginTarget} className="landing-login-btn">
            <LoginButtonIcon />
            <span>Login</span>
          </Link>
        }
      />

      <div className="landing-content">
        <h1 className="landing-title">
          <span className="landing-title-navy">JKLU – </span>
          <span className="landing-title-bright">Campus Pulse</span>
        </h1>
        <p className="landing-tagline">Connect • Interact • Belong</p>
        <p className="landing-description">
          Your campus community, all in one place.
        </p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------
// Organisation Publishing & Post Management Component
// ------------------------------------------------------------------------------
// Client-side upload guard matching server Multer constraints (JPEG/PNG/WEBP/GIF, 5 MB)
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif"
]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Format a byte count into a human-readable file size label (B, KB, or MB).
 */
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Organisation Publishing Studio: allows organisations to create Normal, Poll,
 * and Event posts with optional Cloudinary image/poster uploads and manage
 * their existing posts.
 */
function OrganisationPublishingSection() {
  const [activeTab, setActiveTab] = useState("normal"); // 'normal' | 'poll' | 'event'
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);

  // Form states
  const [caption, setCaption] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const fileInputRef = useRef(null);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [eventData, setEventData] = useState({
    title: "",
    venue: "",
    startAt: "",
    endAt: ""
  });

  // Revoke previous object URL on preview change or unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  // Validate selected image type/size client-side and generate an instant preview URL
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setAlert({
        type: "error",
        message: "Unsupported file type. Please upload a JPEG, PNG, WEBP, or GIF image."
      });
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setAlert({
        type: "error",
        message: "Image is too large. Maximum allowed size is 5 MB."
      });
      e.target.value = "";
      return;
    }

    setAlert(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  // Clear the selected image file, preview object URL, and native file input
  const handleClearImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Fetch all posts created by the logged-in organisation for the management list
  const fetchMyPosts = async () => {
    try {
      setLoadingPosts(true);
      const res = await fetch(`${API_BASE_URL}/api/posts/my-posts`, {
        credentials: "include"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPosts(data.data);
      }
    } catch (err) {
      console.error("Failed to load organisation posts:", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  // Fetch organisation's own posts on mount
  useEffect(() => {
    fetchMyPosts();
  }, []);

  const handleAddPollOption = () => {
    if (pollOptions.length < 6) {
      setPollOptions([...pollOptions, ""]);
    }
  };

  const handlePollOptionChange = (index, value) => {
    const updated = [...pollOptions];
    updated[index] = value;
    setPollOptions(updated);
  };

  const handleRemovePollOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index));
    }
  };

  // Package post fields and optional image file into FormData and publish to /api/posts
  const handlePublish = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (activeTab === "normal" && !caption.trim() && !imageFile) {
      setAlert({
        type: "error",
        message: "Please add a caption or upload an image for your announcement."
      });
      return;
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.append("type", activeTab);

    if (caption.trim()) {
      formData.append("caption", caption.trim());
    }

    if (imageFile) {
      formData.append("image", imageFile);
    }

    if (activeTab === "poll") {
      formData.append(
        "poll",
        JSON.stringify({
          question: pollQuestion,
          options: pollOptions.filter((opt) => opt.trim().length > 0)
        })
      );
    } else if (activeTab === "event") {
      formData.append(
        "event",
        JSON.stringify({
          title: eventData.title,
          venue: eventData.venue,
          startAt: eventData.startAt,
          endAt: eventData.endAt
        })
      );
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/posts`, {
        method: "POST",
        credentials: "include",
        body: formData
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to publish post.");
      }

      setAlert({ type: "success", message: data.message });

      // Reset form fields
      setCaption("");
      handleClearImage();
      setPollQuestion("");
      setPollOptions(["", ""]);
      setEventData({ title: "", venue: "", startAt: "", endAt: "" });

      // Refresh posts list
      fetchMyPosts();
    } catch (err) {
      setAlert({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId) => {
    if (!window.confirm("Are you sure you want to delete this post? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/posts/${postId}`, {
        method: "DELETE",
        credentials: "include"
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to delete post.");
      }

      // Remove post from local state
      setPosts(posts.filter((p) => p._id !== postId));
      setAlert({ type: "success", message: "Post deleted successfully." });
    } catch (err) {
      setAlert({ type: "error", message: err.message });
    }
  };

  return (
    <>
      {/* 1. Content Publishing Form Card */}
      <div className="card">
        <h3 style={{ marginBottom: "0.5rem" }}>Publish New Campus Update</h3>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.25rem", fontSize: "0.9rem" }}>
          Share an announcement, create an interactive poll, or schedule a campus event.
        </p>

        {alert && (
          <div className={`alert ${alert.type === "success" ? "alert-success" : "alert-error"}`}>
            {alert.message}
          </div>
        )}

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
          <button
            type="button"
            className={`btn ${activeTab === "normal" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("normal")}
          >
            📝 Announcement
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "poll" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("poll")}
          >
            📊 Campus Poll
          </button>
          <button
            type="button"
            className={`btn ${activeTab === "event" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("event")}
          >
            📅 Event Schedule
          </button>
        </div>

        <form onSubmit={handlePublish}>
          {/* TAB 1: Normal Announcement */}
          {activeTab === "normal" && (
            <div className="form-group">
              <label>Caption / Description</label>
              <textarea
                className="form-control"
                rows="3"
                placeholder="What would you like to announce to students?"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>
          )}

          {/* TAB 2: Campus Poll */}
          {activeTab === "poll" && (
            <>
              <div className="form-group">
                <label>Poll Question</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Which topic would you like for the next workshop?"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Options (Minimum 2, Maximum 6)</label>
                {pollOptions.map((option, index) => (
                  <div key={index} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`Option ${index + 1}`}
                      value={option}
                      onChange={(e) => handlePollOptionChange(index, e.target.value)}
                      required
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ color: "#ef4444" }}
                        onClick={() => handleRemovePollOption(index)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

                {pollOptions.length < 6 && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ fontSize: "0.85rem", marginTop: "0.25rem" }}
                    onClick={handleAddPollOption}
                  >
                    + Add Option
                  </button>
                )}
              </div>
            </>
          )}

          {/* TAB 3: Event Schedule */}
          {activeTab === "event" && (
            <>
              <div className="form-group">
                <label>Event Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Annual Tech Symposium 2026"
                  value={eventData.title}
                  onChange={(e) => setEventData({ ...eventData, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Venue / Location</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Auditorium / Lab 3 / Football Ground"
                  value={eventData.venue}
                  onChange={(e) => setEventData({ ...eventData, venue: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="form-group">
                  <label>Start Date & Time</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={eventData.startAt}
                    onChange={(e) => setEventData({ ...eventData, startAt: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>End Date & Time</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={eventData.endAt}
                    onChange={(e) => setEventData({ ...eventData, endAt: e.target.value })}
                    required
                  />
                </div>
              </div>
            </>
          )}

          {/* Image / Poster Upload (Available for Announcements, Polls, and Events) */}
          <div className="form-group">
            <label htmlFor="cp-post-image-input">
              {activeTab === "event"
                ? "Event Poster / Banner (Optional)"
                : "Upload Image / Poster (Optional)"}
            </label>

            {!imagePreviewUrl ? (
              <label htmlFor="cp-post-image-input" className="cp-upload-dropzone">
                <input
                  id="cp-post-image-input"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="cp-upload-input"
                />
                <span className="cp-upload-title">Click to choose an image or poster</span>
                <span className="cp-upload-hint">JPEG, PNG, WEBP, or GIF • Max 5 MB</span>
              </label>
            ) : (
              <div className="cp-upload-preview-card">
                <img
                  src={imagePreviewUrl}
                  alt="Selected upload preview"
                  className="cp-upload-preview-img"
                />
                <div className="cp-upload-preview-bar">
                  <span className="cp-upload-file-meta">
                    {imageFile?.name} ({formatFileSize(imageFile?.size || 0)})
                  </span>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="btn btn-outline cp-upload-remove-btn"
                  >
                    Remove Image
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "0.75rem" }}
            disabled={submitting}
          >
            {submitting ? "Uploading & Publishing..." : "🚀 Publish Post"}
          </button>
        </form>
      </div>

      {/* 2. Your Published Posts Section */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h3>Your Published Posts</h3>
          <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Total: {posts.length}
          </span>
        </div>

        {loadingPosts ? (
          <p style={{ color: "var(--text-muted)" }}>Loading your published posts...</p>
        ) : posts.length === 0 ? (
          <div style={{ textAlign: "center", padding: "2rem 1rem", color: "var(--text-muted)" }}>
            <p>You haven't published any posts yet.</p>
            <p style={{ fontSize: "0.85rem" }}>Use the form above to post announcements, polls, or events!</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {posts.map((post) => (
              <div
                key={post._id}
                style={{
                  border: "1px solid var(--border-color)",
                  borderRadius: "var(--radius)",
                  padding: "1.25rem",
                  backgroundColor: "#ffffff"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className="badge">
                      {post.type === "normal" ? "📢 ANNOUNCEMENT" : post.type === "poll" ? "📊 POLL" : "📅 EVENT"}
                    </span>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {new Date(post.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                      })}
                    </span>
                  </div>

                  <button
                    onClick={() => handleDelete(post._id)}
                    className="btn btn-outline"
                    style={{ color: "#ef4444", fontSize: "0.8rem", padding: "0.25rem 0.6rem" }}
                  >
                    🗑️ Delete
                  </button>
                </div>

                {/* Normal Post Content */}
                {post.type === "normal" && (
                  <div>
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt="Post media"
                        style={{
                          width: "100%",
                          maxHeight: "320px",
                          objectFit: "cover",
                          borderRadius: "var(--radius)",
                          marginBottom: "0.75rem"
                        }}
                      />
                    )}
                    <p style={{ fontSize: "0.95rem" }}>{post.caption}</p>
                  </div>
                )}

                {/* Poll Post Content */}
                {post.type === "poll" && (
                  <div>
                    <h4 style={{ marginBottom: "0.75rem" }}>{post.poll?.question}</h4>
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt="Poll attachment"
                        style={{
                          width: "100%",
                          maxHeight: "320px",
                          objectFit: "cover",
                          borderRadius: "var(--radius)",
                          marginBottom: "0.75rem"
                        }}
                      />
                    )}
                    <ul style={{ listStyle: "none", padding: 0 }}>
                      {post.poll?.options?.map((opt) => (
                        <li
                          key={opt.optionId}
                          style={{
                            padding: "0.5rem 0.75rem",
                            backgroundColor: "#f8fafc",
                            borderRadius: "var(--radius)",
                            marginBottom: "0.4rem",
                            fontSize: "0.9rem"
                          }}
                        >
                          • {opt.text}
                        </li>
                      ))}
                    </ul>
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                      Votes: {post.totalVotes || 0}
                    </p>
                  </div>
                )}

                {/* Event Post Content */}
                {post.type === "event" && (
                  <div>
                    <h4 style={{ marginBottom: "0.3rem" }}>{post.event?.title}</h4>
                    <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                      📍 <strong>Venue:</strong> {post.event?.venue}
                    </p>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                      🕒 <strong>Time:</strong>{" "}
                      {new Date(post.event?.startAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short"
                      })}{" "}
                      -{" "}
                      {new Date(post.event?.endAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short"
                      })}
                    </p>
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt={post.event?.title || "Event poster"}
                        style={{
                          width: "100%",
                          maxHeight: "320px",
                          objectFit: "cover",
                          borderRadius: "var(--radius)",
                          marginTop: "0.75rem"
                        }}
                      />
                    )}
                    <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                      Registered Students: {post.totalRegistrations || 0}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// ------------------------------------------------------------------------------
// App Root Component
// ------------------------------------------------------------------------------
  // Routes that render full-bleed layouts without the legacy top navbar
const FULL_BLEED_PATHS = new Set([
  "/",
  "/login",
  "/student/login",
  "/organisation/login",
  "/admin/login",
  "/register",
  "/forgot-password"
]);

/**
 * Router shell controlling navbar visibility and route-to-page mapping.
 */
function AppShell() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const hideNavbar = FULL_BLEED_PATHS.has(pathname) || (pathname === "/dashboard" && isAuthenticated);

  return (
    <>
      {!hideNavbar && <Navigation />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage initialRole="student" />} />
          <Route path="/student/login" element={<LoginPage initialRole="student" />} />
          <Route path="/organisation/login" element={<LoginPage initialRole="organisation" />} />
          <Route path="/admin/login" element={<LoginPage initialRole="admin" />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route
            path="/dashboard"
            element={<Dashboard OrganisationStudio={OrganisationPublishingSection} />}
          />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
