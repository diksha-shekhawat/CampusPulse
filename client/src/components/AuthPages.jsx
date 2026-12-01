// ==============================================================================
// Authentication Pages (client/src/components/AuthPages.jsx)
// ==============================================================================
// Provides the full-screen glassmorphism Login, Student Registration, and
// Password Recovery pages matching the JKLU – Campus Pulse visual identity.

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// LocalStorage key used to persist the user's remembered login identifier & role
const REMEMBER_STORAGE_KEY = "campuspulse_remembered_login";

// Role-specific UI metadata for the unified login & recovery switcher
const ROLE_CONFIG = {
  student: {
    key: "student",
    label: "Student",
    route: "/student/login",
    placeholder: "Email ID / University ID",
    autoComplete: "email"
  },
  organisation: {
    key: "organisation",
    label: "Organisation",
    route: "/organisation/login",
    placeholder: "Organisation ID / University ID",
    autoComplete: "username"
  },
  admin: {
    key: "admin",
    label: "Admin",
    route: "/admin/login",
    placeholder: "Admin Email ID / University ID",
    autoComplete: "email"
  }
};

/**
 * Renders an inline SVG icon corresponding to the selected account role.
 */
function RoleIcon({ roleKey }) {
  if (roleKey === "student") {
    return (
      <svg className="auth-role-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
      </svg>
    );
  }
  if (roleKey === "organisation") {
    return (
      <svg className="auth-role-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  return (
    <svg className="auth-role-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

/**
 * Shared login button arrow icon used on landing, auth headers, and submit buttons.
 */
export function LoginButtonIcon() {
  return (
    <svg className="landing-login-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

function EnvelopeIcon() {
  return (
    <svg className="auth-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="auth-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function EyeToggleIcon({ visible }) {
  if (visible) {
    return (
      <svg className="auth-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg className="auth-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * Shared top header bar for full-bleed landing and authentication pages.
 */
export function AuthBrandHeader({ rightContent, className = "auth-header" }) {
  return (
    <header className={className}>
      <Link to="/" className="landing-logo-link" aria-label="JKLU Campus Pulse Home">
        <img
          src="/JKLU_Logo.png"
          alt="JK Lakshmipat University, Jaipur"
          className="landing-logo-img"
        />
      </Link>
      {rightContent}
    </header>
  );
}

/**
 * Centered branding title and flame divider inside the glassmorphism auth card.
 */
function AuthCardHeading({ subtitle = "Connect • Interact • Belong" }) {
  return (
    <div className="auth-card-head">
      <p className="auth-welcome-line">Welcome to</p>
      <h1 className="auth-brand-title">
        <span className="landing-title-navy">JKLU – </span>
        <span className="landing-title-bright">Campus Pulse</span>
      </h1>
      <p className="auth-tagline">{subtitle}</p>
      <div className="auth-divider" aria-hidden="true">
        <span className="auth-divider-line" />
        <img src="/JKLU_Flame.png" alt="" className="auth-divider-flame" />
        <span className="auth-divider-line" />
      </div>
    </div>
  );
}

/**
 * Safely read remembered login credentials (role + identifier) from localStorage.
 * Passwords are never stored in browser storage.
 */
function loadRememberedLogin() {
  try {
    const raw = localStorage.getItem(REMEMBER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.identifier === "string") {
      return parsed;
    }
  } catch {
    // Ignore storage access or malformed JSON errors
  }
  return null;
}

// ------------------------------------------------------------------------------
// Unified Glassmorphism Login Page (Student / Organisation / Admin)
// ------------------------------------------------------------------------------
export function LoginPage({ initialRole = "student" }) {
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [identifier, setIdentifier] = useState(() => {
    const remembered = loadRememberedLogin();
    return remembered && remembered.role === initialRole ? remembered.identifier : "";
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    const remembered = loadRememberedLogin();
    return Boolean(remembered && remembered.role === initialRole);
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Sync selected role and remembered identifier when the route changes
  useEffect(() => {
    setSelectedRole(initialRole);
    setError("");
    const saved = loadRememberedLogin();
    if (saved && saved.role === initialRole) {
      setIdentifier(saved.identifier);
      setRememberMe(true);
    } else {
      setIdentifier("");
      setRememberMe(false);
    }
  }, [initialRole]);

  const activeConfig = ROLE_CONFIG[selectedRole] || ROLE_CONFIG.student;

  // Navigate to the matching role login URL while replacing history entry
  const handleRoleSwitch = (roleKey) => {
    if (roleKey === selectedRole) return;
    navigate(ROLE_CONFIG[roleKey].route, { replace: true });
  };

  // Clear saved identifier immediately when user unchecks "Remember Me"
  const handleRememberChange = (checked) => {
    setRememberMe(checked);
    if (!checked) {
      try {
        localStorage.removeItem(REMEMBER_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  };

  // Validate inputs, submit role-specific credentials, and persist Remember Me preference
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setError(`Please enter both your ${activeConfig.placeholder.toLowerCase()} and password.`);
      return;
    }

    if ((selectedRole === "student" || selectedRole === "admin") && !trimmedId.includes("@")) {
      setError("Please enter a valid university email address (e.g. name@jklu.edu.in).");
      return;
    }

    setLoading(true);
    try {
      // Organisations sign in with organisationId; students and admins use email
      const credentials =
        selectedRole === "organisation"
          ? { organisationId: trimmedId, password }
          : { email: trimmedId, password };

      await login(selectedRole, credentials);

      try {
        if (rememberMe) {
          localStorage.setItem(
            REMEMBER_STORAGE_KEY,
            JSON.stringify({ role: selectedRole, identifier: trimmedId })
          );
        } else {
          localStorage.removeItem(REMEMBER_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page" aria-label="JKLU – Campus Pulse Login">
      <div className="landing-overlay" aria-hidden="true" />

      <AuthBrandHeader
        rightContent={
          <div className="auth-role-switcher" role="group" aria-label="Select login type">
            {Object.values(ROLE_CONFIG).map((roleItem) => {
              const isActive = selectedRole === roleItem.key;
              return (
                <button
                  key={roleItem.key}
                  type="button"
                  onClick={() => handleRoleSwitch(roleItem.key)}
                  className={`auth-role-pill ${isActive ? "active" : ""}`}
                  aria-pressed={isActive}
                >
                  <RoleIcon roleKey={roleItem.key} />
                  <span>{roleItem.label}</span>
                </button>
              );
            })}
          </div>
        }
      />

      <div className="auth-center-stage">
        <div className="auth-glass-card">
          <AuthCardHeading />

          {error && (
            <div className="alert alert-error auth-alert" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-input-wrap">
              <EnvelopeIcon />
              <input
                type="text"
                name="identifier"
                className="auth-input"
                placeholder={activeConfig.placeholder}
                aria-label={activeConfig.placeholder}
                autoComplete={activeConfig.autoComplete}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="auth-input-wrap">
              <LockIcon />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="auth-input auth-input-password"
                placeholder="Password"
                aria-label="Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeToggleIcon visible={showPassword} />
              </button>
            </div>

            <div className="auth-meta-row">
              <label className="auth-remember-label">
                <input
                  type="checkbox"
                  className="auth-remember-checkbox"
                  checked={rememberMe}
                  onChange={(e) => handleRememberChange(e.target.checked)}
                />
                <span>Remember Me</span>
              </label>

              <Link to="/forgot-password" className="auth-forgot-link">
                Forgot Password?
              </Link>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              <LoginButtonIcon />
              <span>{loading ? "Signing in..." : "Login"}</span>
            </button>
          </form>

          <div className="auth-bottom-cta">
            <p className="auth-bottom-prompt">New to JKLU?</p>
            <Link to="/register" className="auth-create-link">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------
// Student Registration Page (/register)
// ------------------------------------------------------------------------------
export function RegisterPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    course: "BTech",
    enrollmentYear: 2023,
    passingOutYear: 2027
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  // Update controlled student registration form state
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Submit student registration and redirect to dashboard upon auto-login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await registerStudent(formData);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page" aria-label="JKLU – Campus Pulse Student Registration">
      <div className="landing-overlay" aria-hidden="true" />

      <AuthBrandHeader
        rightContent={
          <Link to="/student/login" className="landing-login-btn">
            <LoginButtonIcon />
            <span>Login</span>
          </Link>
        }
      />

      <div className="auth-center-stage">
        <div className="auth-glass-card">
          <AuthCardHeading subtitle="Student Registration • @jklu.edu.in" />

          {error && (
            <div className="alert alert-error auth-alert" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-input-wrap">
              <input
                type="text"
                name="name"
                className="auth-input auth-input-plain"
                placeholder="Full Name (e.g. Aarav Sharma)"
                aria-label="Full Name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-input-wrap">
              <EnvelopeIcon />
              <input
                type="email"
                name="email"
                className="auth-input"
                placeholder="College Email (name@jklu.edu.in)"
                aria-label="College Email Address"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-grid-3">
              <select
                name="course"
                className="auth-input auth-input-plain"
                aria-label="Course or Degree"
                value={formData.course}
                onChange={handleChange}
              >
                <option value="BTech">B.Tech</option>
                <option value="BBA">BBA</option>
                <option value="BDes">B.Des</option>
                <option value="MDes">M.Des</option>
                <option value="MBA">MBA</option>
                <option value="MTech">M.Tech</option>
                <option value="PhD">Ph.D</option>
              </select>

              <input
                type="number"
                name="enrollmentYear"
                className="auth-input auth-input-plain"
                placeholder="Enrollment Year"
                aria-label="Enrollment Year"
                value={formData.enrollmentYear}
                onChange={handleChange}
                required
              />

              <input
                type="number"
                name="passingOutYear"
                className="auth-input auth-input-plain"
                placeholder="Passing Out Year"
                aria-label="Passing Out Year"
                value={formData.passingOutYear}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-input-wrap">
              <LockIcon />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                className="auth-input auth-input-password"
                placeholder="Create Password (min. 6 characters)"
                aria-label="Password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeToggleIcon visible={showPassword} />
              </button>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              <span>{loading ? "Creating Account..." : "Create Account"}</span>
            </button>
          </form>

          <div className="auth-bottom-cta">
            <p className="auth-bottom-prompt">Already have an account?</p>
            <Link to="/student/login" className="auth-create-link">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------
// Password Recovery Flow (/forgot-password)
// ------------------------------------------------------------------------------
export function ForgotPasswordPage() {
  const [roleType, setRoleType] = useState("student");
  const [identifier, setIdentifier] = useState("");
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");

  // Show role-specific admin/IT helpdesk recovery instructions after identifier check
  const handleContinue = (e) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim()) {
      setError("Please enter your Email ID or University ID to view recovery steps.");
      return;
    }
    setChecked(true);
  };

  return (
    <section className="auth-page" aria-label="JKLU – Campus Pulse Password Recovery">
      <div className="landing-overlay" aria-hidden="true" />

      <AuthBrandHeader
        rightContent={
          <Link to="/student/login" className="landing-login-btn">
            <LoginButtonIcon />
            <span>Login</span>
          </Link>
        }
      />

      <div className="auth-center-stage">
        <div className="auth-glass-card">
          <AuthCardHeading subtitle="Account Password Recovery" />

          {error && (
            <div className="alert alert-error auth-alert" role="alert">
              {error}
            </div>
          )}

          {!checked ? (
            <form onSubmit={handleContinue} className="auth-form" noValidate>
              <div className="auth-role-inline" role="group" aria-label="Account type">
                {Object.values(ROLE_CONFIG).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setRoleType(item.key)}
                    className={`auth-role-pill ${roleType === item.key ? "active" : ""}`}
                  >
                    <RoleIcon roleKey={item.key} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="auth-input-wrap">
                <EnvelopeIcon />
                <input
                  type="text"
                  className="auth-input"
                  placeholder={ROLE_CONFIG[roleType].placeholder}
                  aria-label={ROLE_CONFIG[roleType].placeholder}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="auth-submit-btn">
                <span>View Recovery Steps</span>
              </button>
            </form>
          ) : (
            <div className="auth-recovery-box">
              <p className="auth-recovery-title">
                Recovery guidance for <strong>{identifier.trim()}</strong> ({ROLE_CONFIG[roleType].label})
              </p>
              <p className="auth-recovery-text">
                {roleType === "organisation"
                  ? "Organisation credentials are issued and reset by the Campus Pulse Administrator. Please contact your university admin to issue a temporary password, then update it from your Organisation Dashboard."
                  : "Self-service email password reset is not yet enabled on this server. Please contact the Campus Pulse Administrator or JKLU IT Helpdesk with your official @jklu.edu.in account to reset your password."}
              </p>
              <Link to={ROLE_CONFIG[roleType].route} className="auth-submit-btn" style={{ textDecoration: "none" }}>
                <LoginButtonIcon />
                <span>Back to Login</span>
              </Link>
            </div>
          )}

          <div className="auth-bottom-cta">
            <p className="auth-bottom-prompt">Remembered your password?</p>
            <Link to={ROLE_CONFIG[roleType].route} className="auth-create-link">
              Return to Login
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
