# Setup Guide

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env` file in the root directory with:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Start the app:**
   ```bash
   npm start
   ```

## Environment Variables

You need to add your Supabase credentials to a `.env` file:

- `EXPO_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous/public key

You can find these in your Supabase project settings under API.

## Database Setup

Make sure your Supabase database has the following tables:
- `split_spaces`
- `flatmates`
- `expenses`
- `expense_splits`

All tables should have proper RLS (Row Level Security) policies set up.

## Running on Device

- **iOS**: Press `i` in the terminal or use Expo Go app
- **Android**: Press `a` in the terminal or use Expo Go app
- **Web**: Press `w` in the terminal

## Troubleshooting

- If you see Metro bundler errors, try: `expo start -c` (clears cache)
- If dependencies fail, try: `rm -rf node_modules && npm install`
- Make sure your Supabase URL and keys are correct in `.env`

