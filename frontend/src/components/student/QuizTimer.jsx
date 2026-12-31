import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function QuizTimer({
  expiresAt,
  initialRemainingSeconds,
  warningThresholdSeconds = 60,
  onTick,
  onExpire,
}) {
  const [remaining, setRemaining] = useState(() => {
    if (
      initialRemainingSeconds !== undefined &&
      initialRemainingSeconds !== null
    ) {
      return Math.max(0, Math.floor(Number(initialRemainingSeconds)));
    }
    if (expiresAt) {
      const targetMs = new Date(expiresAt).getTime();
      if (!Number.isNaN(targetMs)) {
        return Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      }
    }
    return 0;
  });

  const expiredFiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  // Ancre l'échéance sur remaining_seconds renvoyé par le serveur (évite la dérive d'horloge client)
  useEffect(() => {
    expiredFiredRef.current = false;

    let deadlineMs;
    if (
      initialRemainingSeconds !== undefined &&
      initialRemainingSeconds !== null &&
      !Number.isNaN(Number(initialRemainingSeconds))
    ) {
      deadlineMs =
        Date.now() + Math.max(0, Number(initialRemainingSeconds)) * 1000;
    } else if (expiresAt) {
      const parsed = new Date(expiresAt).getTime();
      deadlineMs = Number.isNaN(parsed) ? Date.now() : parsed;
    } else {
      deadlineMs = Date.now();
    }

    function tick() {
      const next = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemaining(next);
      onTickRef.current?.(next);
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
