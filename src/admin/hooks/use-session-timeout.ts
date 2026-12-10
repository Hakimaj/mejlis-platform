import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/auth';

const IDLE_LIMIT_MS = 20 * 60 * 1000;
const WARNING_WINDOW_MS = 60 * 1000;

export function useSessionTimeout(active: boolean) {
  const [lastActivity, setLastActivity] = useState(() => Date.now());
  const [warningOpen, setWarningOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(WARNING_WINDOW_MS / 1000);
  const warningRef = useRef(false);

  useEffect(() => {
    warningRef.current = warningOpen;
  }, [warningOpen]);

  useEffect(() => {
    if (!active) return;
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'wheel'];
    const onActivity = () => {
      if (!warningRef.current) setLastActivity(Date.now());
    };
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));
    return () => {
      events.forEach((event) => window.removeEventListener(event, onActivity));
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => {
      const idleFor = Date.now() - lastActivity;
      if (idleFor >= IDLE_LIMIT_MS) {
        useAuthStore.getState().forceLogout();
        setWarningOpen(false);
        return;
      }
      if (idleFor >= IDLE_LIMIT_MS - WARNING_WINDOW_MS) {
        setWarningOpen(true);
        setSecondsLeft(Math.max(0, Math.ceil((IDLE_LIMIT_MS - idleFor) / 1000)));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [active, lastActivity]);

  const staySignedIn = () => {
    setWarningOpen(false);
    setLastActivity(Date.now());
  };

  return { warningOpen, secondsLeft, staySignedIn };
}
