"use client";

import { useCallback, useEffect, useState } from "react";

export type Theme = "claro" | "escuro";

const THEME_KEY = "ifome:tema";
const NOTIFY_KEY = "ifome:notificacoes";

const applyTheme = (theme: Theme) => document.documentElement.classList.toggle("dark", theme === "escuro");

// Aplica o tema salvo assim que o app abre (em qualquer tela).
export function ThemeApplier() {
  useEffect(() => {
    applyTheme(localStorage.getItem(THEME_KEY) === "escuro" ? "escuro" : "claro");
  }, []);
  return null;
}

// Preferências do aluno guardadas no navegador (não há campo no banco para isso).
export function usePreferences() {
  const [theme, setThemeState] = useState<Theme>("claro");
  const [notifications, setNotificationsState] = useState(true);

  useEffect(() => {
    setThemeState(localStorage.getItem(THEME_KEY) === "escuro" ? "escuro" : "claro");
    setNotificationsState(localStorage.getItem(NOTIFY_KEY) !== "off");
  }, []);

  const setTheme = useCallback((next: Theme) => {
    localStorage.setItem(THEME_KEY, next);
    setThemeState(next);
    applyTheme(next);
  }, []);

  const setNotifications = useCallback((on: boolean) => {
    localStorage.setItem(NOTIFY_KEY, on ? "on" : "off");
    setNotificationsState(on);
    // Ao ligar o aviso, pede a permissão do navegador (só uma vez).
    if (on && typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, []);

  return { theme, setTheme, notifications, setNotifications };
}
