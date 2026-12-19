import { useEffect, useRef } from "react";
import { usePWAInstall } from "../context/usePWAInstall";

export default function PWAInstallPrompt() {
  const {
    isInstalled,
    canInstall,
    isModalOpen,
    installing,
    closeInstallModal,
    triggerNativeInstall,
  } = usePWAInstall();

  const primaryBtnRef = useRef(null);

  useEffect(() => {
    if (!isModalOpen || !canInstall) return undefined;

    primaryBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !installing) {
        closeInstallModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, canInstall, installing, closeInstallModal]);

  if (isInstalled || !isModalOpen || !canInstall) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      aria-describedby="pwa-install-description"
      onClick={(event) => {
        if (event.target === event.currentTarget && !installing) {
          closeInstallModal();
        }
      }}
    >
      <div className="modal-card pwa-modal-card">
        <div className="pwa-modal-top">
          <span className="pwa-indicator">
            <span className="pwa-indicator-dot" aria-hidden="true" />
            Installable App
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={closeInstallModal}
            disabled={installing}
            aria-label="Dismiss installation prompt"
          >
            ×
          </button>
        </div>

        <div className="pwa-modal-body">
          <div className="pwa-modal-header">
            <img
              src="/pwa-192x192.png"
              alt="GetFly Personal To-Do icon"
              className="pwa-app-icon"
              width="56"
              height="56"
            />
            <div className="pwa-header-text">
              <h2 id="pwa-install-title" className="pwa-modal-title">
                Install GetFly To-Do
              </h2>
              <p id="pwa-install-description" className="pwa-modal-desc">
                Get quick access to your personal tasks directly from your
                device.
              </p>
            </div>
          </div>
        </div>

        <div className="modal-footer pwa-modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={closeInstallModal}
            disabled={installing}
          >
            Not Now
          </button>
          <button
            ref={primaryBtnRef}
            type="button"
            className="btn btn-primary"
            onClick={triggerNativeInstall}
            disabled={installing}
          >
            {installing ? "Installing..." : "Install App"}
          </button>
        </div>
      </div>
    </div>
  );
}
