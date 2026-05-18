import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import { Platform, useColorScheme } from "react-native";
import { AppColors, darkColors, lightColors } from "./index";

const STORAGE_KEY = "app_finance_dark_mode";
const HIDE_BALANCES_KEY = "app_finance_hide_balances";

function getStored(key: string): boolean | null {
  if (Platform.OS === "web") {
    try {
      const val = (global as any).window?.localStorage?.getItem(key);
      if (val === "true") return true;
      if (val === "false") return false;
    } catch {}
  }
  return null;
}

function setStored(key: string, val: boolean) {
  if (Platform.OS === "web") {
    try {
      (global as any).window?.localStorage?.setItem(key, String(val));
    } catch {}
  }
}

interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  colors: AppColors;
  hideBalances: boolean;
  toggleHideBalances: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  toggleTheme: () => {},
  colors: lightColors,
  hideBalances: false,
  toggleHideBalances: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = getStored(STORAGE_KEY);
    if (stored !== null) return stored;
    return scheme === "dark";
  });

  const [hideBalances, setHideBalances] = useState<boolean>(() => {
    return getStored(HIDE_BALANCES_KEY) ?? false;
  });

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      setStored(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const toggleHideBalances = useCallback(() => {
    setHideBalances((prev) => {
      const next = !prev;
      setStored(HIDE_BALANCES_KEY, next);
      return next;
    });
  }, []);

  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors, hideBalances, toggleHideBalances }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
