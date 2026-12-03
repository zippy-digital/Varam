import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Eye,
  EyeOff,
  Flower2,
  Inbox,
  Layers,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import api from "../services/api";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.removeItem("varam_admin_guest_preview");
      localStorage.setItem("varam_admin_token", data.token);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Sign-in failed. Please verify your email and password."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGuestLogin() {
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/guest");
      localStorage.removeItem("varam_admin_guest_preview");
      localStorage.setItem("varam_admin_token", data.token);
    } catch {
      localStorage.removeItem("varam_admin_token");
      localStorage.setItem("varam_admin_guest_preview", "true");
    } finally {
      setBusy(false);
      navigate("/admin/dashboard");
    }
  }

  return (
    <main className="admin-login-page section">
      <div className="admin-login-shell">
        {/* Left Editorial Sanctuary Panel */}
        <section className="admin-login-aside">
          <div className="admin-login-watermark" aria-hidden="true">
            <Flower2 size={220} strokeWidth={0.55} />
          </div>
          <span className="eyebrow light">VARAM LIFE RESET · ADMIN PORTAL</span>
          <h1>
            Welcome back to your <em>care workspace.</em>
          </h1>
          <p>
            Manage client appointments and open time slots, review enquiries,
            and keep your services and site content up to date.
          </p>

          <ul className="admin-login-highlights">
            <li>
              <CalendarDays size={16} />
              <span>Track appointments &amp; assign time slots</span>
            </li>
            <li>
              <Inbox size={16} />
              <span>Review &amp; respond to client enquiries</span>
            </li>
            <li>
              <Layers size={16} />
              <span>Publish services, About page &amp; branding</span>
            </li>
          </ul>
        </section>

        {/* Right Sign-in Card */}
        <section className="admin-login-card-wrap">
          <div className="admin-login-card">
            <div className="admin-login-card-head">
              <span className="admin-login-seal">
                <LockKeyhole size={18} strokeWidth={1.6} />
              </span>
              <div>
                <h2>Admin Sign In</h2>
                <p>Enter your Varam administrator credentials</p>
              </div>
            </div>

            <form className="admin-login-form" onSubmit={handleSubmit}>
              <label className="admin-field">
                <span>Email address</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@varamlifereset.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Password</span>
                <div className="admin-password-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {error && (
                <p className="admin-error-banner" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="button button-dark admin-login-submit"
              >
                <span>{busy ? "Signing in..." : "Sign in to Dashboard"}</span>
                <ArrowRight size={16} />
              </button>

              {import.meta.env.DEV && (
                <button
                  type="button"
                  disabled={busy}
                  className="button button-outline admin-guest-btn"
                  onClick={handleGuestLogin}
                >
                  Continue as guest (read-only preview)
                </button>
              )}
            </form>

            <div className="admin-login-foot">
              <span>
                <ShieldCheck size={14} /> Protected administrator access
              </span>
              <Link to="/" className="text-link">
                Return to website
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
