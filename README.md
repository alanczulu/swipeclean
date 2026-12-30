# SwipeClean

Swipe left to mark a photo for deletion, right to keep it.

## Run with only an iPhone

1. Install "Expo Go" from the App Store and create a free Expo account.
2. On this repository page tap Code > Codespaces > Create codespace on main.
3. In the terminal run these one at a time:

```
npm install
npx expo login --no-browser
npx expo start --tunnel
```

4. Sign in to Expo Go with the same account, tap "Enter URL manually" and enter the exp:// address from the terminal.

## Run with a computer

1. Install Node.js (LTS) on your computer, Windows or Mac.
2. Install "Expo Go" from the App Store.
3. Unzip this folder, open a terminal in it and run:

```
npm install
npx expo start
```

4. Scan the QR code with the iPhone camera. The phone and computer must be on the same Wi-Fi. If it does not connect, run `npx expo start --tunnel`.

This project uses Expo SDK 58. Expo Go from the App Store supports one SDK at a time and is expected to move to SDK 59 in early January 2027. If it says the project is incompatible, run:

```
npx expo install expo@^59.0.0 --fix
```

## Freeing the space

Deleted photos stay in Photos > Recently Deleted for up to 30 days. Empty it to get the space back right away.
