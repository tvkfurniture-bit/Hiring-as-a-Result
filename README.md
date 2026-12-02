# Hiring as a Result

**Request 3 qualified candidates per open role.**  
AI sources, screens, and organizes applicants; experienced human validators verify suitability before publishing a Top-3 shortlist. Revenue is driven deterministically per delivered shortlist or confirmed hire.

---

## Architecture Overview (100% Free Google + GitHub Stack)

| Layer | Service | Role |
| :--- | :--- | :--- |
| **Frontend** | React 18 + TypeScript + Vite (GitHub Pages) | Public marketing, pricing calculator, open roles portal, Client Shortlist Room, Validator Workbench, Admin Command Centre |
| **Backend API** | Google Apps Script Web App (`gas/`) | Single authoritative HTTPS JSON RPC backend (`doGet` / `doPost`), RBAC, rate limiting, automation, AI calls |
| **Database** | Google Sheets (`HiringAsAResult_DB`) | Single authoritative 17-tab relational workbook with `LockService` concurrency protection |
| **File Storage** | Google Drive (`/HiringAsAResult/...`) | Private storage for CVs, Job Descriptions, PDF Invoices, and daily JSON backups |
| **AI Engine** | Google Gemini Free Tier (`UrlFetchApp`) | Rubric structuring, Boolean sourcing kits, CV parsing, advisory screening, with transparent deterministic fallbacks |
| **Comms & Calendar** | `MailApp` + `CalendarApp` | Transactional notifications, PDF invoice emails, and Google Calendar interviews |

---

## Repository Structure

```text
├── .github/workflows/deploy.yml       # Free GitHub Actions CI/CD to GitHub Pages
├── gas/                               # Google Apps Script Backend
│   ├── appsscript.json                # Runtime manifest & minimal OAuth scopes
│   ├── Config.gs                      # Schemas, enums, ScriptProperties, deterministic fee calculator
│   ├── Database.gs                    # Sheets ORM, setupDatabase(), LockService, CacheService
│   ├── Security.gs                    # Iterated salted SHA-256, sessions, RBAC, sanitization, audit logs
│   ├── DriveService.gs                # Private folder provisioning, CV/JD uploads, PDF invoices, backups
│   ├── GeminiService.gs               # Gemini Free Tier client + deterministic fallbacks
│   ├── AutomationService.gs           # MailApp, CalendarApp, PDF invoicing, referrals, scheduled sweeps
│   ├── Controllers.gs                 # Public, Auth, Client, Validator, and Admin controllers
│   ├── Router.gs                      # doGet / doPost RPC dispatcher
│   └── Tests.gs                       # Server-side unit & live schema tests
└── frontend/                          # React + TypeScript + Vite SPA
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── config/constants.ts
        ├── context/AuthContext.tsx
        ├── services/api.ts
        ├── styles/global.css
        ├── types/index.ts
        ├── utils/formatters.ts
        ├── components/
        │   ├── Layout.tsx
        │   └── CandidateDossierModal.tsx
        ├── pages/
        │   ├── HomePage.tsx
        │   ├── ServicesPricingPage.tsx
        │   ├── OpenRolesPage.tsx
        │   ├── InfoPages.tsx
        │   ├── AuthPages.tsx
        │   ├── ClientDashboard.tsx
        │   ├── ValidatorWorkbench.tsx
        │   └── AdminDashboard.tsx
        └── tests/
            └── feeCalculator.test.ts
