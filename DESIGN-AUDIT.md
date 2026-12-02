# DESIGN AUDIT — MONSSIF CLASSROOM

**Date:** 2026-12-01  
**Branch:** `arena/c189e28b-fr-class-rom`  
**Production:** `https://monssif-classroom.vercel.app`

---

## 1. EXISTING ARCHITECTURE

### Tech Stack
| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| Auth / DB / Storage | Supabase |
| Routing | React Router DOM |
| Icons | Lucide React |
| ZIP generation | JSZip |
| PWA | Service Worker + Vite PWA |

### Project Structure
```
src/
├── App.tsx                 # Route orchestrator + cinematic intro coordinator
├── main.tsx                # Entry point, font imports, global error handlers
├── index.css               # Design tokens, theme palettes, keyframes, utilities
├── contexts/
│   ├── AuthContext.tsx     # Supabase auth, session, profile, username→email RPC
│   ├── ThemeContext.tsx    # Graphite/Emerald × Light/Dark/System (8 palettes)
│   └── LanguageContext.tsx # FR/AR translations, dir/lang before-paint
├── components/
│   ├── Layout.tsx          # Shell: sidebar, top bar, mobile drawer, bottom nav
│   ├── MonssifIntro.tsx    # Cinematic loading experience (wordmark, progress, indicator)
│   ├── ProtectedRoute.tsx  # Role guards, public routes, force-change-password gate
│   ├── ui.tsx              # Barrel: Button, Input, Card, Modal, TallyStrip, etc.
│   ├── ui/                 # shadcn primitives (button, input, card, dialog, etc.)
│   ├── AssignmentForm.tsx
│   ├── ConfirmDialog.tsx
│   ├── DataTable.tsx
│   ├── DeadlineRail.tsx
│   ├── ErrorBoundary.tsx
│   ├── FileIcon.tsx
│   ├── FilePreview.tsx
│   ├── FileSpine.tsx
│   ├── FileUpload.tsx
│   ├── ListRow.tsx
│   ├── PageHeader.tsx
│   ├── Section.tsx
│   ├── StatusPill.tsx
│   └── SubmissionReceipt.tsx
├── lib/
│   ├── supabase.ts         # Supabase client, storage bucket, synthetic email
│   ├── constants.ts        # Allowed extensions, formatters, status labels
│   ├── types.ts            # TS interfaces for all domain models
│   ├── upload.ts           # XHR upload with progress, signed URLs, download
│   └── zip.ts              # Client-side ZIP download for submissions
├── i18n/
│   └── index.ts            # FR + AR translation keys (identical key sets)
└── pages/
    ├── Login.tsx
    ├── ForceChangePassword.tsx
    ├── StudentDashboard.tsx
    ├── TeacherDashboard.tsx
    ├── AdminDashboard.tsx
    ├── Assignments.tsx
    ├── AssignmentDetail.tsx
    ├── Submissions.tsx
    ├── Users.tsx
    ├── Classes.tsx
    ├── Audit.tsx
    └── Settings.tsx
```

### Design System (Current State)

**Color identities:** Graphite & Champagne (default), Emerald & Ivory (alternative)  
**Appearance modes:** Light, Dark, System → 8 theme combinations total  
**Spacing:** 4px grid (0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px)  
**Radius:** 8px / 12px / 16px / 24px / full  
**Motion:** 120–180ms, ease-out cubic-bezier, opacity/transform only  
**Typography:** Inter Tight (condensed display), Inter (UI), Noto Sans Arabic (Arabic RTL)  
**Borders:** Hairline 1px, `border-border` tokens, softened in latest refinement  

**Key shared components:**
- `TallyStrip` — compact real-data statistics strip
- `DeadlineRail` — editorial deadline timeline
- `StatusPill` — unified status with French/Arabic labels
- `FileSpine` — file list presentation
- `SubmissionReceipt` — upload confirmation receipt
- `PageHeader`, `Section`, `ListRow`, `DataTable`, `ConfirmDialog`, `SectionHeader`

### Routes & Role Matrix
| Route | Student | Teacher | Admin | Notes |
|-------|---------|---------|-------|-------|
| `/login` | ✓ | ✓ | ✓ | Public |
| `/change-password` | ✓ | ✓ | ✓ | Forced first login |
| `/dashboard` | ✓ | ✓ | ✓ | Role-based redirect |
| `/assignments` | ✓ | ✓ | ✓ | List + create/edit/delete |
| `/assignments/:id` | ✓ | ✓ | ✓ | Detail + upload |
| `/submissions` | ✗ | ✓ | ✓ | Review + grade + ZIP |
| `/users` | ✗ | ✗ | ✓ | User management + bulk import |
| `/classes` | ✗ | ✓ | ✓ | Single-class overview |
| `/audit` | ✗ | ✗ | ✓ | Activity log |
| `/settings` | ✓ | ✓ | ✓ | Profile, theme, language |

---

## 2. CURRENT USER JOURNEYS

### Student
1. Cinematic intro → Login → Dashboard (assignments + deadlines + stats)
2. View assignment detail → Upload file → Submission receipt
3. Check feedback + grades in history section
4. Update profile / settings

### Teacher
1. Cinematic intro → Login → Dashboard (class overview + recent submissions)
2. Review submissions → Grade + feedback → Mark reviewed
3. Create/edit assignments → Download student ZIP
4. Manage class (teacher access)

### Administrator
1. Cinematic intro → Login → Dashboard (platform stats + audit timeline)
2. Manage users (create, edit, disable, reset password, bulk import)
3. Manage the single class → Audit log → Settings

---

## 3. FUNCTIONALITY THAT MUST REMAIN UNCHANGED

- Supabase authentication (username → email RPC, password sign-in)
- Role-based authorization (admin / teacher / student)
- RLS policies and storage security (private `submissions` bucket)
- Signed URLs for file download
- Admin Edge Function (`/functions/v1/admin-users`) for user management
- Forced password change on first login (`must_change_password`)
- File upload with real progress, file validation, download
- Submission history, feedback, grading (0–20)
- ZIP download of selected submissions
- French + Arabic translations (identical key sets)
- RTL support for Arabic (`dir="rtl"`, `lang="ar"`)
- Light/Dark/System themes + Graphite/Emerald color identities
- All existing routes and workflows
- PWA behavior

---

## 4. CURRENT VISUAL STATE (Already Implemented)

The "Cinematic Folio" visual identity has already been applied across all pages:

- **Loading:** Cinematic full-screen intro with MONSSIF wordmark, "MONSSIF // DIGITAL LAB" signature, thin progress line, minimal pulse indicator, smooth exit
- **Login:** Cinematic graphite background, centered brand wordmark, minimal form, refined inputs
- **Dashboards:** Compact editorial headers, TallyStrip stats, DeadlineRail, StatusPill, refined cards
- **Typography:** Inter Tight condensed for brand/headings, Inter for UI, Noto Sans Arabic for RTL
- **Themes:** All 4 combinations (Graphite/Emerald × Light/Dark) + System
- **Motion:** 120–180ms ease-out, `prefers-reduced-motion` respected, no artificial delays

---

## 5. TECHNICAL CONSTRAINTS

- **Never merge into `main`** (per current instructions)
- **Never deploy to production** (per current instructions)
- **Work only on `arena/c189e28b-fr-class-rom`**
- No backend, Supabase, RLS, schema, or storage changes
- No fake data or fake features
- No service-role key exposure
- `prefers-reduced-motion` must be respected
- Arabic must never inherit Latin uppercase/letter-spacing
- Logical CSS properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`)

---

## 6. OPPORTUNITIES FOR FURTHER REFINEMENT

Based on the audit, the following areas could be elevated in Phase 3–4:

1. **Motion language** — Page transitions, masked reveals, drawer interactions could be more choreographed
2. **Typography hierarchy** — Larger, more expressive display typography for page titles
3. **Empty states** — More distinctive, brand-aligned empty state illustrations/compositions
4. **File presentation** — More refined file cards, document previews
5. **Mobile** — Dedicated mobile layouts beyond the bottom nav
6. **Micro-interactions** — Hover states, focus rings, pressed feedback could be more refined

---

## 7. VERIFICATION RESULTS (Latest)

| Check | Result |
|-------|--------|
| `tsc -b` | 0 errors |
| `oxlint` | 0 errors |
| `npm run build` | Success |

---

*End of audit. Proceeding to Phase 2 — Design Direction.*