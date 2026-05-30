# Project Information for opencode AI Agent

## 1. PROJECT OVERVIEW
- **App name**: Tontine Manager
- **Purpose**: Tontine management application for users in Togo and neighboring countries
- **Stack**: 
  - Frontend: React 18 + Vite + Tailwind CSS
  - Backend: Node.js + Express + SQLite
- **Ports**: 
  - Frontend: 5173
  - Backend: 4000

## 2. PROJECT STRUCTURE
- `/frontend/`: React frontend application
  - `/frontend/src/`: Source code for frontend
  - `/frontend/src/components/`: Reusable UI components (Modal, DatePicker, etc.)
  - `/frontend/src/pages/`: Page components (Groups, GroupDetail, etc.)
  - `/frontend/src/utils/`: Utility functions (formatting, haptics, etc.)
- `/backend/`: Node.js backend with SQLite database
- `/docs/`: Documentation files

## 3. CODING RULES
- Always use inline styles for modal/overlay containers (iOS Safari compatibility)
- Never use dvh/svh units (iOS Safari bugs)
- Always use native `<input type="date">` on mobile (with isTouchDevice check)
- Haptic feedback via `src/utils/haptic.js` for all interactions
- All colors via Tailwind teal-dark (`#007F66`) — no arbitrary values
- Always build and confirm 0 errors after changes

## 4. KNOWN IOS SAFARI BUGS ALREADY FIXED
- Bottom sheet `overflow:hidden` blocks child scroll → use simple overlay
- Programmatic `.click()` on date input blocked → use visible native input
- vh units incorrect → avoided entirely

## 5. LAUNCH COMMANDS
- Backend: `cd backend && node index.js`
- Frontend: `cd frontend && npm run dev`
- Build: `cd frontend && npm run build`

## 6. BUSINESS CONTEXT
- **Target market**: Togo, Benin, Côte d'Ivoire
- **Monetization**: Freemium + payment commission (FedaPay/Flooz/TMoney)
- **Competitor**: Paykko