// Set EXPO_PUBLIC_API_URL in .env.local before starting Expo.
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';
