# FlatShare Expenses - Mobile App

A React Native mobile application for managing shared expenses among flatmates/roommates.

## Features

- 🔐 **Authentication**: Secure login/signup with Supabase
- 👥 **Flatmate Management**: Add, edit, and delete flatmates
- 💰 **Expense Tracking**: Track expenses with split functionality
- 📊 **Reports & Settlements**: View balance summaries and settlement calculations
- 📁 **SplitSpaces**: Organize expenses into different groups/spaces
- 📋 **Copy to Clipboard**: Copy settlement summaries and expense reports

## Tech Stack

- **React Native** with Expo
- **TypeScript**
- **React Navigation** (Stack + Bottom Tabs)
- **React Native Paper** (UI Components)
- **Supabase** (Backend & Authentication)
- **AsyncStorage** (Local Storage)

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (for Mac) or Android Studio (for Android)

### Installation

1. **Clone/Navigate to the project directory:**
   ```bash
   cd flatmate-settle-mobile
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Create a `.env` file in the root directory:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server:**
   ```bash
   npm start
   ```

5. **Run on device/simulator:**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app on your phone

## Project Structure

```
flatmate-settle-mobile/
├── App.tsx                 # Root component
├── src/
│   ├── config/
│   │   ├── supabase.ts    # Supabase client configuration
│   │   └── theme.ts       # App theme configuration
│   ├── contexts/
│   │   └── SplitSpaceContext.tsx  # Global SplitSpace state
│   ├── navigation/
│   │   ├── AppNavigator.tsx       # Main navigation
│   │   └── TabNavigator.tsx       # Bottom tab navigation
│   ├── screens/
│   │   ├── AuthScreen.tsx         # Login/Signup
│   │   ├── DashboardScreen.tsx    # Flatmates management
│   │   ├── ExpensesScreen.tsx     # Expense tracking
│   │   ├── ReportsScreen.tsx      # Reports & settlements
│   │   └── SplitSpacesScreen.tsx  # SplitSpace management
│   ├── types/
│   │   └── index.ts       # TypeScript type definitions
│   └── utils/
│       ├── calculations.ts # Balance & settlement calculations
│       └── formatters.ts   # Date & currency formatters
└── package.json
```

## Database Schema

The app uses the following Supabase tables:
- `split_spaces`: Expense groups/spaces
- `flatmates`: Flatmate information
- `expenses`: Expense records
- `expense_splits`: Expense splitting details

Make sure your Supabase database has these tables set up with proper RLS policies.

## Key Features Implementation

### Authentication
- Email/password authentication via Supabase
- Session persistence with AsyncStorage
- Automatic session refresh

### SplitSpaces
- Create multiple expense groups
- Switch between SplitSpaces
- Isolated data per SplitSpace

### Expense Management
- Add expenses with title, amount, date
- Select who paid
- Split expenses between multiple flatmates
- Edit and delete expenses

### Reports
- Date range filtering
- Balance summary table
- Settlement calculations
- Copy to clipboard functionality

## Building for Production

### iOS
```bash
expo build:ios
```

### Android
```bash
expo build:android
```

## Troubleshooting

1. **Metro bundler issues**: Clear cache with `expo start -c`
2. **Supabase connection errors**: Verify environment variables
3. **Navigation errors**: Ensure all dependencies are installed

## License

MIT

# splitpro_mobile
