# Void Warden — Cloud TestFlight Setup (No Mac Required)

Pre-configured for **Expo EAS Build → Apple TestFlight** with a `1024×1024` App Store icon and zero local Xcode dependency.

## 1. Placeholders Needed

| Setting | Where to Set | Where to Get It |
| :--- | :--- | :--- |
| **Apple ID Email** | `eas.json` → `submit.production.ios.appleId` | Your Apple Developer account email |
| **Apple Team ID** | `eas.json` → `submit.production.ios.appleTeamId` | [developer.apple.com/account](https://developer.apple.com/account) → Membership |
| **App Store Connect App ID** | `eas.json` → `submit.production.ios.ascAppId` | App Store Connect → Your App → App Information → Apple ID |
| **iOS Bundle ID** | `EXPO_PUBLIC_IOS_BUNDLE_ID` | e.g. `com.yourname.voidwarden` |
| **EAS Project ID** | `app.config.ts` (`eas init` fills it) | Run `npx eas-cli@latest init` once |

## 2. Build & Submit to TestFlight from the Cloud

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --latest
```
