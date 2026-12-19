import { useEffect, useState } from "react";
import Alert from "../components/Alert";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAuth } from "../context/useAuth";
import { profileApi } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ProfilePage() {
  const { updateUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Profile form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileErrors, setProfileErrors] = useState({});
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;

    profileApi
      .get()
      .then((res) => {
        if (!active) return;
        setName(res.profile.name || "");
        setEmail(res.profile.email || "");
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || "Failed to load profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const validateProfile = () => {
    const nextErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.name = "Name is required.";
    } else if (trimmedName.length > 80) {
      nextErrors.name = "Name must be 80 characters or fewer.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    setProfileErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileFeedback(null);

    if (!validateProfile()) return;

    setSavingProfile(true);
    try {
      const res = await profileApi.update({
        name: name.trim(),
        email: email.trim(),
      });
      setName(res.profile.name);
      setEmail(res.profile.email);
      updateUser(res.profile);
      setProfileFeedback({
        type: "success",
        message: "Profile updated successfully.",
      });
    } catch (err) {
      setProfileFeedback({
        type: "error",
        message: err.message || "Failed to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePassword = () => {
    const nextErrors = {};

    if (!currentPassword) {
      nextErrors.currentPassword = "Current password is required.";
    }

    if (!newPassword) {
      nextErrors.newPassword = "New password is required.";
    } else if (newPassword.length < 8) {
      nextErrors.newPassword =
        "New password must contain at least 8 characters.";
    }

    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setPasswordErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordFeedback(null);

    if (!validatePassword()) return;

    setSavingPassword(true);
    try {
      const res = await profileApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordErrors({});
      setPasswordFeedback({
        type: "success",
        message: res.message || "Password changed successfully.",
      });
    } catch (err) {
      setPasswordFeedback({
        type: "error",
        message: err.message || "Failed to change password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <LoadingSpinner label="Loading profile..." />
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Profile Settings</h1>
          <p className="page-subtitle">
            Manage your account information and password.
          </p>
        </div>
      </header>

      {loadError && (
        <Alert
          type="error"
          message={loadError}
          onDismiss={() => setLoadError("")}
        />
      )}

      <div className="profile-grid">
        <section className="panel" aria-labelledby="profile-info-heading">
          <div className="panel-header">
            <h2 id="profile-info-heading" className="panel-title">
              Personal Information
            </h2>
          </div>
          <div className="panel-body">
            {profileFeedback && (
              <Alert
                type={profileFeedback.type}
                message={profileFeedback.message}
                onDismiss={() => setProfileFeedback(null)}
              />
            )}

            <form onSubmit={handleProfileSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="profile-name" className="form-label">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  className={`form-input ${
                    profileErrors.name ? "is-invalid" : ""
                  }`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  aria-invalid={Boolean(profileErrors.name)}
                  aria-describedby={
                    profileErrors.name ? "profile-name-error" : undefined
                  }
                  disabled={savingProfile}
                />
                {profileErrors.name && (
                  <p id="profile-name-error" className="form-error">
                    {profileErrors.name}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="profile-email" className="form-label">
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  className={`form-input ${
                    profileErrors.email ? "is-invalid" : ""
                  }`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(profileErrors.email)}
                  aria-describedby={
                    profileErrors.email ? "profile-email-error" : undefined
                  }
                  disabled={savingProfile}
                />
                {profileErrors.email && (
                  <p id="profile-email-error" className="form-error">
                    {profileErrors.email}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingProfile}
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </div>
        </section>

        <section className="panel" aria-labelledby="profile-password-heading">
          <div className="panel-header">
            <h2 id="profile-password-heading" className="panel-title">
              Change Password
            </h2>
          </div>
          <div className="panel-body">
            {passwordFeedback && (
              <Alert
                type={passwordFeedback.type}
                message={passwordFeedback.message}
                onDismiss={() => setPasswordFeedback(null)}
              />
            )}

            <form onSubmit={handlePasswordSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="current-password" className="form-label">
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  className={`form-input ${
                    passwordErrors.currentPassword ? "is-invalid" : ""
                  }`}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  aria-invalid={Boolean(passwordErrors.currentPassword)}
                  aria-describedby={
                    passwordErrors.currentPassword
                      ? "current-password-error"
                      : undefined
                  }
                  disabled={savingPassword}
                />
                {passwordErrors.currentPassword && (
                  <p id="current-password-error" className="form-error">
                    {passwordErrors.currentPassword}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="new-password" className="form-label">
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  className={`form-input ${
                    passwordErrors.newPassword ? "is-invalid" : ""
                  }`}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  aria-invalid={Boolean(passwordErrors.newPassword)}
                  aria-describedby={
                    passwordErrors.newPassword
                      ? "new-password-error"
                      : undefined
                  }
                  disabled={savingPassword}
                />
                {passwordErrors.newPassword && (
                  <p id="new-password-error" className="form-error">
                    {passwordErrors.newPassword}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirm-password" className="form-label">
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  className={`form-input ${
                    passwordErrors.confirmPassword ? "is-invalid" : ""
                  }`}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={Boolean(passwordErrors.confirmPassword)}
                  aria-describedby={
                    passwordErrors.confirmPassword
                      ? "confirm-password-error"
                      : undefined
                  }
                  disabled={savingPassword}
                />
                {passwordErrors.confirmPassword && (
                  <p id="confirm-password-error" className="form-error">
                    {passwordErrors.confirmPassword}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingPassword}
              >
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
