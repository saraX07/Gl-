import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";

function computeRemainingSeconds(expiresAt, fallbackSeconds = 0) {
  if (expiresAt) {
    const targetMs = new Date(expiresAt).getTime();
    if (!Number.isNaN(targetMs)) {
      return Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    }
  }
  return Math.max(0, Number(fallbackSeconds) || 0);
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function QuizTimer({
  expiresAt,
  initialRemainingSeconds = 0,
  warningThresholdSeconds = 60,
  onExpire,
}) {
  const [remaining, setRemaining] = useState(() =>
    computeRemainingSeconds(expiresAt, initialRemainingSeconds)
  );
  const expiredFiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expiredFiredRef.current = false;
    const deadlineMs = expiresAt
      ? new Date(expiresAt).getTime()
      : Date.now() + Math.max(0, Number(initialRemainingSeconds) || 0) * 1000;

    function tick() {
      const next = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onExpireRef.current?.();
      }
    }

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt, initialRemainingSeconds]);

  const isWarning = remaining > 0 && remaining <= warningThresholdSeconds;
  const isExpired = remaining === 0;

  return (
    <div
      className={`qa-timer-pill ${isWarning ? "warning" : ""} ${
        isExpired ? "expired" : ""
      }`}
      role="timer"
      aria-live="off"
      aria-label={`Temps restant : ${formatClock(remaining)}`}
    >
      {isWarning || isExpired ? (
        <AlertTriangle size={16} aria-hidden="true" />
      ) : (
        <Clock size={16} aria-hidden="true" />
      )}
      <span>{isExpired ? "Temps écoulé" : formatClock(remaining)}</span>
    </div>
  );
}
