import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6366f1',
    secondary: '#8b5cf6',
    tertiary: '#a78bfa',
    error: '#ef4444',
    background: '#ffffff',
    surface: '#f9fafb',
    surfaceVariant: '#f3f4f6',
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onSurface: '#111827',
    onSurfaceVariant: '#6b7280',
    outline: '#e5e7eb',
    outlineVariant: '#d1d5db',
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#818cf8',
    secondary: '#a78bfa',
    tertiary: '#c4b5fd',
    error: '#f87171',
    background: '#111827',
    surface: '#1f2937',
    surfaceVariant: '#374151',
    onPrimary: '#ffffff',
    onSecondary: '#ffffff',
    onSurface: '#f9fafb',
    onSurfaceVariant: '#d1d5db',
    outline: '#4b5563',
    outlineVariant: '#6b7280',
  },
};

