# 🍲 FoodSaver

> **Save Food. Feed People. Reduce Waste.**

FoodSaver is a full-stack surplus food donation platform connecting commercial kitchens and restaurants with verified NGOs and shelters. By digitizing surplus food donation, real-time claiming, and secure PIN/QR handoffs, FoodSaver minimizes commercial food waste and drives measurable ESG impact.

---

## 🔗 Quick Links & Deployments

| Resource | Link |
| :--- | :--- |
| 🚀 **Live Backend API (Render)** | [https://foodsaver-i6db.onrender.com/](https://foodsaver-i6db.onrender.com/) *(Health: `/api/health`)* |
| 📱 **Android APK Download** | [Download FoodSaver APK](https://drive.google.com/file/d/1563lBueOGrimnGoCE0VnSCmBMnD6vj3-/) |
| 🎥 **Project Walkthrough & Demo Video** | [Watch Demo Video](https://drive.google.com/file/d/1ZT9eqS0qGIRbQIeDXnrl_sF-V60Gw53V/view?usp=sharing) |

---

## 🌟 Key Highlights

- **Multi-Role RBAC:** Dedicated dashboards and workflows for **Restaurants**, **NGOs**, and **Super Admins**.
- **Food Safety Compliance:** Enforces FSSAI license verification, storage temperatures (Room Temp, Cold 4°C, Hot Box 60°C), allergen declarations, and strict pickup cutoff timers.
- **Geospatial Discovery:** Real-time `$near` geospatial food feeds and visual radar maps within custom kilometer radiuses.
- **Atomic Reservation & Secure Handshake:** Race-condition-safe food claiming with 6-digit PIN and dynamic QR code verification.
- **ESG & Environmental Footprint:** Automated calculation of meals rescued, CO₂e diverted (kg), water conserved (liters), and UN SDG 12.3 digital impact certificates.
- **Responsive Architecture:** Built with Expo SDK 58 and React Native Paper, supporting Android, iOS, and responsive web shells with centered layout containers.

---

## 🛠️ Technology Stack

### Backend
- **Runtime:** Node.js (CommonJS)
- **Framework:** Express.js
- **Database:** MongoDB Atlas (Mongoose ODM) with 2dsphere Geospatial Indexing
- **Authentication:** JWT (JSON Web Tokens) with bcryptjs (12 salt rounds)
- **Security:** Helmet, CORS, input sanitization, and strict role guards

### Mobile / Web
- **Core:** React Native (Expo SDK 58)
- **UI & Design:** React Native Paper, Material Community Icons, Custom Theme (Forest Green `#248B45` & Mint `#F6FBF5`)
- **Navigation:** React Navigation (Native Stack & Bottom Tabs)
- **Storage & Network:** Axios with JWT interceptors, AsyncStorage

---

## 📂 Project Structure

```
foodsaver/
├── backend/
│   ├── config/             # Database connection & Atlas setup
│   ├── controllers/        # Business logic (Auth, FoodListing, NGO, Restaurant, Admin, Analytics)
│   ├── middleware/         # JWT verification, RBAC guards, Approval checks
│   ├── models/             # Mongoose schemas (User, Restaurant, NGO, FoodListing, Notification, ModerationLog)
│   ├── routes/             # REST endpoints
│   ├── scripts/            # Integration & end-to-end test suites
│   ├── utils/              # Token generation & security helpers
│   ├── app.js              # Express app configuration
│   └── server.js           # Server bootstrap & socket initialization
│
└── mobile/
    ├── assets/             # Brand logos & icons
    ├── src/
    │   ├── components/     # Decomposed reusable components
    │   │   ├── common/     # StatCard, EsgImpactBanner
    │   │   ├── food/       # FoodCard
    │   │   ├── forms/      # FoodImagePicker, SafetyTimerPicker, AllergenPicker, FoodSafetyDeclaration
    │   │   ├── layout/     # ScreenLayout (Universal responsive wrapper)
    │   │   └── modals/     # ClaimModal, PickupPassModal, PickupVerificationModal, SuccessModal
    │   ├── constants/      # Brand colors, typography, spacing
    │   ├── context/        # AuthContext session state & token management
    │   ├── navigation/     # Auth, Restaurant, NGO, Admin, App navigators
    │   ├── screens/        # Modular screen implementations
    │   └── services/       # Axios API client modules
    ├── App.js              # Expo root entry point
    └── app.json            # Expo configuration
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- MongoDB Atlas account or local MongoDB instance
- Expo CLI (`npm install -g expo-cli`)

### 2. Backend Setup
```bash
cd foodsaver/backend
npm install
cp .env.example .env
# Configure your MONGODB_URI and JWT_SECRET in .env
npm run dev
```

### 3. Mobile Setup
```bash
cd foodsaver/mobile
npm install
npx expo start
```
- Press `w` to open in browser.
- Press `a` or scan QR code via Expo Go for Android.
- Press `i` or scan QR code via Expo Go for iOS.

---

## 🧪 Testing Suites

Run backend integration tests:
```bash
cd foodsaver/backend
node scripts/testPhase5.js   # Restaurant food donation tests
node scripts/testPhase6.js   # NGO discovery & claiming tests
node scripts/testPhase7.js   # Admin verification & RBAC tests
```

Verify mobile production bundle:
```bash
cd foodsaver/mobile
npx expo export --platform web
```

---

## 📜 License
MIT License. Built with passion to fight hunger and reduce food waste.
