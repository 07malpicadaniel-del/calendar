"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import type { Calendar, Gift, Scene } from "../lib/types";
import { giftArt } from "./gift-art";

const CLAIMS = "adviento-2026-reclamos";
const PREVIEW_CLAIMS = "adviento-2026-reclamos-prueba";
const ornaments = ["✦", "❋", "✷", "❄", "✧"];

const scenes: Record<Scene, { heading: string; action: string }> = {
  pajamas: { heading: "Una noche acogedora", action: "Levantar la manta" },
  zelda: { heading: "Junto a la fogata", action: "Abrir el recetario" },
  pokemon: { heading: "Un sobre misterioso", action: "Abrir el sobre" },
  boots: { heading: "Sigue las huellas", action: "Llegar a la caja" },
  makeup: { heading: "El estuche de Navidad", action: "Abrir el estuche" },
  parcel: { heading: "Una sorpresa escondida", action: "Ver la pista" },
};

function readClaims(key: string): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(saved)) return saved.filter((day) => Number.isInteger(day) && day >= 1 && day <= 25);
  } catch {
    // The calendar also works when storage is unavailable.
  }
  return [];
}

function countdown(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value) => String(value).padStart(2, "0")).join(":");
  const days = Math.floor(seconds / 86_400);
  return days ? `${days} d · ${clock}` : clock;
}

function Quiz({ questions }: { questions: Extract<Gift, { kind: "quiz" }>["questions"] }) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  return (
    <form className="quiz" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
      {questions.map(({ prompt, answer }, index) => (
        <div key={prompt}>
          <label htmlFor={`answer-${index}`}>{prompt}</label>
          <input id={`answer-${index}`} value={answers[index] ?? ""} required disabled={submitted}
            onChange={(event) => {
              const value = event.target.value;
              setAnswers((current) => {
                const next = [...current];
                next[index] = value;
                return next;
              });
            }} />
          {submitted && <p className="quiz-answer">Respuesta · {answer}</p>}
        </div>
      ))}
      {!submitted && <button type="submit" className="button secondary">Ver las respuestas</button>}
    </form>
  );
}

function GiftContent({ gift, day }: { gift: Gift; day: number }) {
  switch (gift.kind) {
    case "photo":
      return <figure className="photo"><img src={`/api/gifts/${day}?foto=1`} alt={gift.alt} /></figure>;
    case "music":
      return <>
        {gift.text && <p className="gift-text">{gift.text}</p>}
        {gift.link && <a className="button secondary" href={gift.link} target="_blank" rel="noreferrer">Escuchar en Spotify</a>}
      </>;
    case "quiz":
      return <Quiz questions={gift.questions} />;
    case "voucher":
      return <div className="voucher"><span aria-hidden="true">✦</span><p>{gift.text}</p></div>;
    default:
      return <p className="gift-text">{gift.text}</p>;
  }
}

function GiftDialog({ day, claimed, onClose, onClaim, onUnauthorized }: {
  day: number;
  claimed: boolean;
  onClose: () => void;
  onClaim: (day: number) => void;
  onUnauthorized: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [gift, setGift] = useState<Gift | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const scene = gift?.kind === "gift" ? scenes[gift.scene] : null;
  const art = giftArt[day - 1];
  const artwork = {
    "--gift-image": `url(/gift-backdrops/${art.image}.webp)`,
    "--gift-accent": art.color,
    "--gift-ink": art.ink,
    "--gift-position": art.position,
  } as CSSProperties;

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/gifts/${day}`, { cache: "no-store", signal: controller.signal });
        if (response.status === 401) {
          onUnauthorized();
          return;
        }
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || "No pudimos abrir el regalo.");
        }
        setGift(await response.json());
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "No pudimos abrir el regalo.");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [day, attempt, onUnauthorized]);

  useEffect(() => {
    if (revealed) title.current?.focus();
  }, [revealed]);

  return (
    <dialog ref={dialog} aria-labelledby="gift-title" style={artwork}
      className={`gift-dialog${scene && !revealed ? " scene" : ""}${revealed ? " revealed" : ""}`}
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="dialog-inner">
        <button type="button" className="close-button" aria-label="Volver al calendario" onClick={onClose}>×</button>
        <div className="gift-card">
          <header className="gift-heading">
            <span className="gift-seal" aria-hidden="true">{art.motif}</span>
            <p className="eyebrow">{day} de diciembre</p>
            <h2 id="gift-title" ref={title} tabIndex={-1}>
              {gift ? (scene && !revealed ? scene.heading : gift.title) : "Tu regalo"}
            </h2>
          </header>
          {!gift && !error && <p role="status">Buscando tu sorpresa…</p>}
          {error && <>
            <p role="alert">{error}</p>
            <button className="button secondary" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Reintentar</button>
          </>}
          {gift && scene && !revealed &&
            <button className="button" onClick={() => setRevealed(true)}>{scene.action}</button>}
          {gift && (!scene || revealed) && <div className="gift-detail">
            <GiftContent gift={gift} day={day} />
            <div className="claim-row">
              <button className="button" disabled={claimed} onClick={() => onClaim(day)}>
                {claimed ? "✓ Reclamado" : "Reclamar regalo"}
              </button>
              {claimed && <span role="status" className="sr-only">Regalo reclamado</span>}
            </div>
          </div>}
        </div>
      </div>
    </dialog>
  );
}

export function Advent() {
  const [access, setAccess] = useState<"loading" | "locked" | "open">("loading");
  const [calendar, setCalendar] = useState<Calendar | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [statusError, setStatusError] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [guestClaims, setGuestClaims] = useState<number[]>([]);
  const [previewClaims, setPreviewClaims] = useState<number[]>([]);
  const claims = calendar?.preview ? previewClaims : guestClaims;
  const [storageError, setStorageError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const sample = useRef(0);
  const request = useRef<AbortController | null>(null);
  const refreshTimer = useRef<number | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);

  const showInvite = useCallback(() => {
    request.current?.abort();
    window.clearTimeout(refreshTimer.current);
    setSelected(null);
    setCalendar(null);
    setStatusError("");
    setInviteError("");
    setStorageError("");
    setAccess("locked");
  }, []);

  const refresh = useCallback(async function refreshStatus() {
    window.clearTimeout(refreshTimer.current);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch("/api/calendar", { cache: "no-store", signal: controller.signal });
      if (response.status === 401) {
        showInvite();
        return "unauthorized";
      }
      if (!response.ok) throw new Error("Estado del calendario no disponible");
      const result: Calendar = await response.json();
      if (controller.signal.aborted) return;
      sample.current = performance.now();
      setAccess("open");
      setCalendar(result);
      setStatusError("");
      setRemaining(result.nextUnlock === null ? null : result.nextUnlock - result.serverNow);
      if (result.nextUnlock !== null) {
        refreshTimer.current = window.setTimeout(refreshStatus, Math.min(result.nextUnlock - result.serverNow + 100, 2_147_483_647));
      }
    } catch {
      if (controller.signal.aborted) return;
      setStatusError("No pudimos conectar con el calendario.");
      refreshTimer.current = window.setTimeout(refreshStatus, 15000);
    }
  }, [showInvite]);

  useEffect(() => {
    void refresh();
    setGuestClaims(readClaims(CLAIMS));
    setPreviewClaims(readClaims(PREVIEW_CLAIMS));
    const syncClaims = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === CLAIMS || event.key === null) setGuestClaims(readClaims(CLAIMS));
      if (event.key === PREVIEW_CLAIMS || event.key === null) setPreviewClaims(readClaims(PREVIEW_CLAIMS));
    };
    window.addEventListener("storage", syncClaims);
    return () => {
      request.current?.abort();
      window.clearTimeout(refreshTimer.current);
      window.removeEventListener("storage", syncClaims);
    };
  }, [refresh]);

  useEffect(() => {
    if (access !== "open") return;
    const resume = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
    };
  }, [access, refresh]);

  useEffect(() => {
    if (calendar?.nextUnlock == null) return;
    const unlock = calendar.nextUnlock;
    const interval = window.setInterval(() => {
      setRemaining(unlock - calendar.serverNow - (performance.now() - sample.current));
    }, 250);
    return () => window.clearInterval(interval);
  }, [calendar]);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setInviteError("");
    const code = new FormData(event.currentTarget).get("code");
    try {
      const response = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setInviteError(data?.error || "No pudimos validar el código. Inténtalo otra vez.");
        return;
      }
      if (await refresh() === "unauthorized") {
        setInviteError("El código es válido, pero no pudimos guardar tu sesión. Abre el enlace directamente en el navegador y revisa que permita cookies.");
      }
    } catch {
      setInviteError("No pudimos conectar. Inténtalo otra vez.");
    } finally {
      setSubmitting(false);
    }
  }

  async function returnToStart() {
    setLeaving(true);
    try {
      const response = await fetch("/api/access", { method: "DELETE" });
      if (!response.ok) throw new Error();
      showInvite();
      window.requestAnimationFrame(() => document.getElementById("access-code")?.focus());
    } catch {
      setStatusError("No pudimos cerrar la sesión. Inténtalo otra vez.");
    } finally {
      setLeaving(false);
    }
  }

  function claim(day: number) {
    if (!calendar || day > calendar.availableDays) return;
    const key = calendar.preview ? PREVIEW_CLAIMS : CLAIMS;
    const next = [...new Set([...claims, ...readClaims(key), day])];
    const setClaims = calendar.preview ? setPreviewClaims : setGuestClaims;
    setClaims(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setStorageError("");
    } catch {
      setStorageError("El navegador no pudo guardar tu progreso. Se conservará mientras esta pestaña siga abierta.");
    }
  }

  function closeGift() {
    setSelected(null);
    window.requestAnimationFrame(() => trigger.current?.focus());
  }

  return (
    <main className={`site ${access === "open" ? "" : "invite-site"}`}>
      <header className="masthead">
        <span className="wordmark"><span className="emblem" aria-hidden="true">✷</span> Diciembre contigo</span>
        <div className="masthead-actions">
          <span className="date-mark">1–25 DIC · 2026</span>
          {access === "open" && <button type="button" className="button secondary home-button" disabled={leaving} onClick={returnToStart}>
            {leaving ? "Volviendo…" : "Volver al inicio"}
          </button>}
        </div>
      </header>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span aria-hidden="true">✦</span> Calendario de Adviento</p>
          <h1 id="hero-title">Diciembre<br /><em>contigo</em></h1>
          <p className="hero-description">Veinticinco sorpresas, una para cada día hasta Navidad.</p>
        </div>
        <div className="hero-art" aria-hidden="true" />
      </section>
      {access !== "open" &&
        <section className="invite" aria-labelledby="invite-title">
          {access === "locked" ? <>
            <h2 id="invite-title">Una invitación para ti</h2>
            <form onSubmit={enter}>
              <label htmlFor="access-code">Código de invitación</label>
              <div className="invite-controls">
                <input id="access-code" name="code" type="password" autoComplete="current-password" required maxLength={128} />
                <button className="button" disabled={submitting}>{submitting ? "Abriendo…" : "Entrar"}</button>
              </div>
              {inviteError && <p className="message" role="alert">{inviteError}</p>}
            </form>
          </> : <p role="status">Preparando tu calendario…</p>}
          {statusError && <p className="message" role="alert">{statusError} <button className="text-button" onClick={refresh}>Reintentar</button></p>}
        </section>}
      {calendar && access === "open" &&
        <section className="calendar" aria-labelledby="calendar-title">
          <div className="calendar-heading">
            <div>
              <h2 id="calendar-title">{calendar.preview ? "Vista previa de los regalos" : "Abre un regalo"}</h2>
              <p>{claims.filter((day) => day <= calendar.availableDays).length} de {calendar.days}
                {calendar.preview ? " reclamados en la prueba" : " reclamados"}</p>
            </div>
            {!calendar.preview && <div className="clock">
              {remaining === null ? <strong>¡Feliz Navidad!</strong> : <>
                <span>{calendar.availableDays + 1} de diciembre · {remaining <= 0 ? "Abriendo…" : "Se abre en"}</span>
                <strong aria-label={remaining <= 0 ? "Actualizando" : undefined}>{countdown(remaining)}</strong>
              </>}
            </div>}
          </div>
          {!calendar.preview && <p className="timezone">Desde el 1 de diciembre, se abre un regalo nuevo cada día a las 12:00 p. m. de Ciudad de México. Puedes volver a abrir los anteriores.</p>}
          {statusError && <p className="message" role="alert">{statusError} <button className="text-button" onClick={refresh}>Reintentar</button></p>}
          {storageError && <p className="message" role="status">{storageError}</p>}
          <ol className="gift-grid">
            {Array.from({ length: calendar.days }, (_, index) => {
              const day = index + 1;
              const available = day <= calendar.availableDays;
              const claimed = available && claims.includes(day);
              const state = claimed ? "Reclamado" : available ? "Disponible" : "Bloqueado";
              return (
                <li key={day}>
                  <button type="button" className={`tile ${claimed ? "claimed" : available ? "available" : "locked"} ${day === 25 ? "final-day" : ""}`}
                    disabled={!available} aria-label={`${day} de diciembre, ${state}`}
                    onClick={(event) => { trigger.current = event.currentTarget; setSelected(day); }}>
                    <span className="tile-symbol" aria-hidden="true">{claimed ? "✓" : ornaments[index % ornaments.length]}</span>
                    <span className="tile-day">{String(day).padStart(2, "0")}</span>
                    <span className="tile-state">{state}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>}
      {selected !== null && calendar && <GiftDialog key={selected} day={selected}
        claimed={claims.includes(selected)}
        onClose={closeGift} onClaim={claim} onUnauthorized={showInvite} />}
    </main>
  );
}
