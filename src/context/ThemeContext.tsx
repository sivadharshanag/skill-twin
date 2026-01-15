import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type ThemeMode = 'neon' | 'dark' | 'light';

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  themes: { id: ThemeMode; name: string; description: string }[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const themes = [
  { id: 'neon' as ThemeMode, name: 'Neon', description: 'Vibrant blue accents on dark background' },
  { id: 'dark' as ThemeMode, name: 'Dark', description: 'Classic dark mode with neutral tones' },
  { id: 'light' as ThemeMode, name: 'Light', description: 'Clean and bright interface' },
];

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const savedTheme = localStorage.getItem('skilltwin-theme') as ThemeMode;
    return savedTheme || 'neon';
  });

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    localStorage.setItem('skilltwin-theme', newTheme);
  };

  useEffect(() => {
    // Remove all theme classes
    document.documentElement.classList.remove('theme-neon', 'theme-dark', 'theme-light');
    // Add current theme class
    document.documentElement.classList.add(`theme-${theme}`);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
