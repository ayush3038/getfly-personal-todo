import { useCallback, useEffect, useState } from "react";
import { PWAInstallContext } from "./usePWAInstall";

const SESSION_DISMISSED_KEY = "getfly_pwa_prompt_seen";

function logDev(message, details) {
  if (import.meta.env.DEV) {
    if (details !== undefined) {
      console.info(`[PWA Install] ${message}`, details);
    } else {
      console.info(`[PWA Install] ${message}`);
    }
  }
}

function detectStandalone() {
  if (typeof window === "undefined") return false;
  const isStandaloneMedia =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  const isIOSStandalone = window.navigator?.standalone === true;
  return isStandaloneMedia || isIOSStandalone;
}

// Capture early beforeinstallprompt events fired before React mounts
let earlyDeferredPrompt = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    earlyDeferredPrompt = event;
    logDev("Early beforeinstallprompt captured before mount");
  });
}

export function PWAInstallProvider({ children }) {
  const [isInstalled, setIsInstalled] = useState(() => {
    const standalone = detectStandalone();
    logDev("Initial standalone detection", { standalone });
    return standalone;
  });
  const [deferredPrompt, setDeferredPrompt] = useState(
    () => earlyDeferredPrompt
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  const resetPromptSuppression = useCallback(() => {
    sessionStorage.removeItem(SESSION_DISMISSED_KEY);
    logDev("Session suppression cleared (getfly_pwa_prompt_seen removed)");
    if (!isInstalled && deferredPrompt) {
      setIsModalOpen(true);
    }
  }, [isInstalled, deferredPrompt]);

  useEffect(() => {
    if (import.meta.env.DEV && typeof window !== "undefined") {
      window.__resetPWAInstallPrompt = resetPromptSuppression;
      return () => {
        delete window.__resetPWAInstallPrompt;
      };
    }
    return undefined;
  }, [resetPromptSuppression]);

  useEffect(() => {
    if (isInstalled) {
      logDev("App is running in standalone/installed mode; install UI disabled");
      return undefined;
    }

    const evaluateEligibility = (promptEvent) => {
      const hasPrompt = Boolean(promptEvent);
      const suppressed =
        sessionStorage.getItem(SESSION_DISMISSED_KEY) === "true";

      logDev("Installation popup eligibility", {
        isInstalled: false,
        deferredPromptAvailable: hasPrompt,
        sessionStorageSuppressed: suppressed,
      });

      if (hasPrompt && !suppressed) {
        sessionStorage.setItem(SESSION_DISMISSED_KEY, "true");
        setIsModalOpen(true);
      } else if (hasPrompt && suppressed) {
        logDev(
          "Popup suppressed by sessionStorage (getfly_pwa_prompt_seen=true). Call window.__resetPWAInstallPrompt() in dev to reset."
        );
      }
    };

    if (earlyDeferredPrompt) {
      evaluateEligibility(earlyDeferredPrompt);
    }

    const mediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(display-mode: standalone)")
        : null;

    const handleDisplayModeChange = (event) => {
      logDev("display-mode: standalone changed", { matches: event.matches });
      if (event.matches) {
        earlyDeferredPrompt = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
        setIsModalOpen(false);
        setInstalling(false);
      }
    };

    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      earlyDeferredPrompt = event;
      logDev("beforeinstallprompt received");

      if (detectStandalone()) {
        logDev("Ignoring beforeinstallprompt because app is standalone");
        setIsInstalled(true);
        setDeferredPrompt(null);
        setIsModalOpen(false);
        return;
      }

      setDeferredPrompt(event);
      evaluateEligibility(event);
    };

    const handleAppInstalled = () => {
      logDev("appinstalled event received");
      earlyDeferredPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIsModalOpen(false);
      setInstalling(false);
    };

    const noPromptTimer = import.meta.env.DEV
      ? window.setTimeout(() => {
          if (!earlyDeferredPrompt && !detectStandalone()) {
            logDev(
              "beforeinstallprompt not received yet (browser may not support it or criteria not met)"
            );
          }
        }, 3000)
      : null;

    if (mediaQuery?.addEventListener) {
      mediaQuery.addEventListener("change", handleDisplayModeChange);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      if (noPromptTimer) window.clearTimeout(noPromptTimer);
      if (mediaQuery?.removeEventListener) {
        mediaQuery.removeEventListener("change", handleDisplayModeChange);
      }
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [isInstalled]);

  const openInstallModal = useCallback(() => {
    if (isInstalled || !deferredPrompt) return;
    sessionStorage.setItem(SESSION_DISMISSED_KEY, "true");
    setIsModalOpen(true);
  }, [isInstalled, deferredPrompt]);

  const closeInstallModal = useCallback(() => {
    if (!installing) {
      sessionStorage.setItem(SESSION_DISMISSED_KEY, "true");
      setIsModalOpen(false);
    }
  }, [installing]);

  const triggerNativeInstall = useCallback(async () => {
    if (!deferredPrompt) return { outcome: "unavailable" };

    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      logDev("Native install prompt userChoice", choiceResult);

      earlyDeferredPrompt = null;
      setDeferredPrompt(null);

      if (choiceResult?.outcome === "accepted") {
        setIsInstalled(true);
      }
      setIsModalOpen(false);
      return choiceResult;
    } catch (err) {
      logDev("Native install prompt failed", err);
      return { outcome: "error" };
    } finally {
      setInstalling(false);
    }
  }, [deferredPrompt]);

  const canInstall = !isInstalled && Boolean(deferredPrompt);

  return (
    <PWAInstallContext.Provider
      value={{
        isInstalled,
        canInstall,
        isModalOpen,
        installing,
        openInstallModal,
        closeInstallModal,
        triggerNativeInstall,
      }}
    >
      {children}
    </PWAInstallContext.Provider>
  );
}
