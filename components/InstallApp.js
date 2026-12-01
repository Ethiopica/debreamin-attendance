"use client";

import { useEffect, useState } from "react";

const HIDE_KEY = "attendance-install-hide";

function isAppleDevice() {
  const ua = window.navigator.userAgent || "";
  const touchMac = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(ua) || touchMac;
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

export default function InstallApp() {
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [ios, setIos] = useState(false);
  const [promptEvent, setPromptEvent] = useState(null);

  useEffect(() => {
    const apple = isAppleDevice();
    setIos(apple);
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(HIDE_KEY) === "1";
    } catch {
      dismissed = false;
    }
    if (!isStandalone() && !dismissed) setHidden(false);
    setReady(true);

    function onPrompt(event) {
      event.preventDefault();
      setPromptEvent(event);
      setHidden(false);
    }
    function onInstalled() {
      setHidden(true);
      setPromptEvent(null);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!ready || hidden) return null;

  async function install() {
    if (!promptEvent) return;
    promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") setHidden(true);
  }

  function dismiss() {
    try {
      window.localStorage.setItem(HIDE_KEY, "1");
    } catch {
      /* Private browsing can block storage. Hiding still works for this visit. */
    }
    setHidden(true);
  }

  return (
    <section className="install-card">
      <h2>በስልክ ይጫኑ</h2>
      <p>መተግበሪያው በመነሻ ገጽ ላይ ይቀመጣል እና እንደ መተግበሪያ ሙሉ ገጽ ይከፈታል።</p>
      {ios ? (
        <ol>
          <li>Safari ይክፈቱ።</li>
          <li>የማጋራት ምልክቱን ይንኩ።</li>
          <li>«Add to Home Screen» ይምረጡ።</li>
          <li>«Open as Web App» ክፍት ይሁን፣ ከዚያ Add ይጫኑ።</li>
        </ol>
      ) : (
        <p>አንድሮይድ ላይ Chrome ይክፈቱና «መተግበሪያ ጫን» ወይም የአሳሽ ምናሌውን Install app ይጫኑ።</p>
      )}
      <div className="actions">
        {promptEvent ? (
          <button type="button" className="primary" onClick={install}>
            መተግበሪያውን ጫን
          </button>
        ) : null}
        <button type="button" className="ghost" onClick={dismiss}>
          ደብቅ
        </button>
      </div>
    </section>
  );
}
