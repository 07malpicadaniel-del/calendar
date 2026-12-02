"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Calendar, Gift, Scene } from "../lib/types";
import { giftArt } from "./gift-art";

const CLAIMS = "adviento-2026-reclamos";
const DAY_MS = 24 * 60 * 60 * 1000;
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

function splitTime(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return {
    days: Math.floor(seconds / 86_400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };
}

function formatCountdownLong(milliseconds: number) {
  const { days, hours, minutes, seconds } = splitTime(milliseconds);
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return days ? `${days}d ${hh}h ${mm}m ${ss}s` : `${hh}h ${mm}m ${ss}s`;
}

function formatCountdownTile(milliseconds: number) {
  const { days, hours, minutes, seconds } = splitTime(milliseconds);
  if (days > 0) return `En ${days}d ${hours}h`;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

function lockedLabel(day: number, calendar: Calendar, nowMs: number, remaining: number | null) {
  if (day === calendar.availableDays + 1 && remaining !== null) {
    return remaining <= 0 ? "Abriendo…" : formatCountdownTile(remaining);
  }
  const currentDayIndex = Math.floor((nowMs - calendar.firstUnlock) / DAY_MS);
  const daysUntil = (day - 1) - currentDayIndex;
  if (daysUntil <= 1) return "Mañana";
  return `En ${daysUntil} días`;
}

function GiftPhoto({ day, alt }: { day: number; alt: string }) {
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  if (failed) {
    return (
      <div className="photo-error">
        <p role="alert">No pudimos cargar la foto.</p>
        <button type="button" className="button secondary" onClick={() => { setFailed(false); setRetry((count) => count + 1); }}>
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <figure className="photo">
      <img
        src={`/api/gifts/${day}?foto=1${retry ? `&r=${retry}` : ""}`}
        alt={alt}
        onError={() => setFailed(true)}
      />
    </figure>
  );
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
      return <GiftPhoto day={day} alt={gift.alt} />;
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

function GiftDialog({ day, claimed, onClose, onClaim }: {
  day: number;
  claimed: boolean;
  onClose: () => void;
  onClaim: (day: number) => void;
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
  }, [day, attempt]);

  useEffect(() => {
    if (revealed) title.current?.focus();
  }, [revealed]);

  return (
    <dialog ref={dialog} aria-labelledby="gift-title" style={artwork}
      className={`gift-dialog${scene && !revealed ? " scene" : ""}${revealed ? " revealed" : ""}`}
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}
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
            <button type="button" className="button secondary" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Reintentar</button>
          </>}
          {gift && scene && !revealed &&
            <button type="button" className="button" onClick={() => setRevealed(true)}>{scene.action}</button>}
          {gift && (!scene || revealed) && <div className="gift-detail">
            <GiftContent gift={gift} day={day} />
            <div className="claim-row">
              <button type="button" className="button" disabled={claimed} onClick={() => onClaim(day)}>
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

export function Advent({ initialCalendar }: { initialCalendar: Calendar }) {
  const [calendar, setCalendar] = useState<Calendar>(initialCalendar);
  const [nowMs, setNowMs] = useState<number>(initialCalendar.serverNow);
  const [statusError, setStatusError] = useState("");
  const [claims, setClaims] = useState<number[]>([]);
  const [storageError, setStorageError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const clockOffset = useRef(0);
  const unlockRequested = useRef<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const refreshTimer = useRef<number | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);

  const refresh = useCallback(async function refreshStatus() {
    window.clearTimeout(refreshTimer.current);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch("/api/calendar", { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Estado del calendario no disponible");
      const result: Calendar = await response.json();
      if (controller.signal.aborted) return;
      clockOffset.current = result.serverNow - Date.now();
      unlockRequested.current = null;
      setCalendar(result);
      setNowMs(result.serverNow);
      setStatusError("");
      if (result.nextUnlock !== null) {
        const delay = Math.min(Math.max(result.nextUnlock - result.serverNow + 250, 500), 2_147_483_647);
        refreshTimer.current = window.setTimeout(refreshStatus, delay);
      }
      return result;
    } catch {
      if (controller.signal.aborted) return;
      setStatusError("No pudimos actualizar el reloj del calendario.");
      refreshTimer.current = window.setTimeout(refreshStatus, 15000);
      return null;
    }
  }, []);

  useEffect(() => {
    clockOffset.current = initialCalendar.serverNow - Date.now();
    void refresh();
    setClaims(readClaims(CLAIMS));
    const syncClaims = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === CLAIMS || event.key === null) setClaims(readClaims(CLAIMS));
    };
    window.addEventListener("storage", syncClaims);
    return () => {
      request.current?.abort();
      window.clearTimeout(refreshTimer.current);
      window.removeEventListener("storage", syncClaims);
    };
  }, [initialCalendar.serverNow, refresh]);

  useEffect(() => {
    const resume = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
    };
  }, [refresh]);

  useEffect(() => {
    if (calendar.nextUnlock == null) return;
    const unlock = calendar.nextUnlock;
    const interval = window.setInterval(() => {
      const estimatedNow = Date.now() + clockOffset.current;
      setNowMs(estimatedNow);
      if (estimatedNow >= unlock && unlockRequested.current !== unlock) {
        unlockRequested.current = unlock;
        void refresh();
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [calendar, refresh]);

  function claim(day: number) {
    if (day > calendar.availableDays) return;
    const next = [...new Set([...claims, ...readClaims(CLAIMS), day])];
    setClaims(next);
    try {
      localStorage.setItem(CLAIMS, JSON.stringify(next));
      setStorageError("");
    } catch {
      setStorageError("El navegador no pudo guardar tu progreso. Se conservará mientras esta pestaña siga abierta.");
    }
  }

  function closeGift() {
    setSelected(null);
    window.requestAnimationFrame(() => trigger.current?.focus());
  }

  const remaining = calendar.nextUnlock != null ? calendar.nextUnlock - nowMs : null;
  const claimedCount = claims.filter((day) => day <= calendar.availableDays).length;

  return (
    <main className="site">
      <header className="masthead">
        <span className="wordmark"><span className="emblem" aria-hidden="true">✷</span> Diciembre contigo</span>
        <span className="date-mark">1–25 DIC · 2026</span>
      </header>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span aria-hidden="true">✦</span> Calendario de Adviento</p>
          <h1 id="hero-title">Diciembre<br /><em>contigo</em></h1>
          <p className="hero-description">Veinticinco sorpresas, una para cada día hasta Navidad.</p>
        </div>
        <div className="hero-art" aria-hidden="true" />
      </section>
      <section className="calendar" aria-labelledby="calendar-title">
        <div className="calendar-heading">
          <div>
            <h2 id="calendar-title">Abre un regalo</h2>
            <p>
              {claimedCount} de {calendar.days} reclamados ·{" "}
              {calendar.availableDays === 1 ? "1 regalo disponible" : `${calendar.availableDays} regalos disponibles`}
            </p>
          </div>
          <div className="clock">
            {remaining === null ? (
              <>
                <span className="clock-label">25 de diciembre</span>
                <strong className="clock-time">¡Feliz Navidad!</strong>
                <span className="clock-note">Todos los regalos están abiertos</span>
              </>
            ) : (
              <>
                <span className="clock-label">
                  {calendar.availableDays === 0 ? "Primer regalo" : "Siguiente regalo"} · {calendar.availableDays + 1} de diciembre
                </span>
                <strong className="clock-time" aria-label={remaining <= 0 ? "Actualizando" : undefined}>
                  {remaining <= 0 ? "Abriendo…" : formatCountdownLong(remaining)}
                </strong>
                <span className="clock-note">Se desbloquea a medianoche (CDMX)</span>
              </>
            )}
          </div>
        </div>
        <p className="timezone">
          Cada día de diciembre, del 1 al 25, se abre un regalo nuevo a medianoche (hora de Ciudad de México). Puedes volver a abrir los anteriores cuando quieras.
        </p>
        {statusError && <p className="message" role="alert">{statusError} <button type="button" className="text-button" onClick={refresh}>Reintentar</button></p>}
        {storageError && <p className="message" role="status">{storageError}</p>}
        <ol className="gift-grid">
          {Array.from({ length: calendar.days }, (_, index) => {
            const day = index + 1;
            const available = day <= calendar.availableDays;
            const claimed = available && claims.includes(day);
            const isNext = !available && day === calendar.availableDays + 1;
            const state = claimed
              ? "Reclamado"
              : available
                ? "Disponible"
                : lockedLabel(day, calendar, nowMs, remaining);
            const ariaState = claimed
              ? "Reclamado"
              : available
                ? "Disponible"
                : isNext && remaining !== null
                  ? `Bloqueado, se abre en ${formatCountdownLong(remaining)}`
                  : `Bloqueado, ${state.toLowerCase()}`;
            return (
              <li key={day}>
                <button
                  type="button"
                  className={`tile ${claimed ? "claimed" : available ? "available" : "locked"}${isNext ? " next-day" : ""}${day === 25 ? " final-day" : ""}`}
                  disabled={!available}
                  aria-label={`${day} de diciembre, ${ariaState}`}
                  onClick={(event) => { trigger.current = event.currentTarget; setSelected(day); }}
                >
                  <span className="tile-symbol" aria-hidden="true">{claimed ? "✓" : ornaments[index % ornaments.length]}</span>
                  <span className="tile-day">{String(day).padStart(2, "0")}</span>
                  <span className="tile-state">{state}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      {selected !== null && (
        <GiftDialog
          key={selected}
          day={selected}
          claimed={claims.includes(selected)}
          onClose={closeGift}
          onClaim={claim}
        />
      )}
    </main>
  );
}
