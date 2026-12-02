# DESIGN DIRECTION — MONSSIF CLASSROOM

**Date:** 2026-12-01  
**Branch:** `arena/c189e28b-fr-class-rom`  
**Status:** Established (Phase 1–3 already implemented)  
**Reference principles:** OBVERSE (interaction craftsmanship, motion) + ORVANTE (editorial typography, composition) — translated into an original educational identity

---

## 1. BRAND IDENTITY

**Product:** MONSSIF CLASSROOM  
**Studio signature:** MONSSIF // DIGITAL LAB  
**Tagline:** One class. All projects. One place.  
**Audience:** One Moroccan high-school class — students, teacher, administrator

**Personality:** Creative, technical, precise, minimal, confident, modern, editorial, cinematic, calm, comfortable.

---

## 2. VISUAL SYSTEM

### Color Identities

**Graphite & Champagne (Default)**
| Token | Dark | Light |
|-------|------|-------|
| Background | `#191919` | `#F4F0E8` |
| Sidebar | `#1E1E1C` | `#FFFFFF` |
| Surface | `#252523` | `#FFFFFF` |
| Elevated | `#30302E` | `#EBE7DE` |
| Border | `#3A3935` | `#E5E0D6` |
| Primary text | `#F4F0E8` | `#242321` |
| Secondary text | `#B7B2A8` | `#77746D` |
| Accent | `#C7B99F` | `#8C806D` |

**Emerald & Ivory (Alternative)**
| Token | Dark | Light |
|-------|------|-------|
| Background | `#14251F` | `#F5F3EC` |
| Sidebar | `#192E25` | `#FFFFFF` |
| Surface | `#203B31` | `#FFFFFF` |
| Elevated | `#29483A` | `#EAEDE5` |
| Border | `#354A40` | `#DFE6DD` |
| Primary text | `#F5F3EC` | `#1C2922` |
| Secondary text | `#AEBDB2` | `#748276` |
| Accent | `#477A62` | `#477A62` |

**Modes:** Light, Dark, System → 8 theme combinations total  
**Border:** Hairline 1px, `border-border` token (softened, no bright white)

### Typography

| Role | Font | Use |
|------|------|-----|
| Display / Brand | Inter Tight (condensed) | MONSSIF wordmark, page titles, selected headings |
| UI / Body | Inter | Interface content, forms, tables |
| Arabic | Noto Sans Arabic | Arabic content with RTL, own scale (+1px, line-height 1.65) |

**Rules:**
- Body: 14–16px
- Tabular numerals for all numeric data (`font-variant-numeric: tabular-nums`)
- No uppercase for long text, no excessive letter-spacing
- Arabic: no uppercase/tracking/italics, dedicated line-height 1.65
- `font-display: swap`, self-hosted via @fontsource, Latin + Latin-Extended subset

### Spacing & Radius

- 4px grid: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px
- Radius: 8px (sm), 12px (md), 16px (lg), 24px (xl), full

### Motion

| Token | Value | Use |
|-------|-------|-----|
| fast | 120ms ease-out | Hover, focus, micro-interactions |
| base | 160ms ease-out | Page transitions, modal open/close |
| slow | 200ms ease-out | Cinematic progress, entrance/exit |

- Opacity and transform only
- `prefers-reduced-motion` disables non-essential animation
- No artificial delays, no layout flashes

---

## 3. CINEMATIC LOADING EXPERIENCE

**File:** `src/components/MonssifIntro.tsx`

**Composition:**
- Full-screen deep graphite background with subtle radial texture
- Centered MONSSIF wordmark (Inter Tight condensed)
- CLASSROOM label beneath
- "MONSSIF // DIGITAL LAB" brand signature line
- Thin horizontal champagne progress line (animated)
- Minimal pulse indicator (6px circle)

**Behavior:**
- Shows only during genuine auth loading
- Completes when Supabase `getSession()` resolves (regardless of session existence)
- No artificial delays, never traps users
- Smooth entrance/exit (400ms fade + 300ms scale)
- Unauthenticated → Login page; Authenticated → Role dashboard
- `prefers-reduced-motion` respected (animations disabled)

---

## 4. APPLICATION SHELL

**Layout** (`src/components/Layout.tsx`):

**Desktop:**
- Fixed left sidebar (w-72) with brand logo, role-aware navigation, account area
- Sticky top bar with language/theme toggles, compact logo
- Main content max-w-6xl, centered

**Mobile:**
- Top bar with hamburger menu
- Drawer sidebar (slide-up animation)
- Bottom navigation (5 items max, with truncation)
- Safe-area support (pb-safe, pt-safe)

**Role-aware navigation:**
| Item | Student | Teacher | Admin |
|------|---------|---------|-------|
| Tableau de bord | ✓ | ✓ | ✓ |
| Exposés | ✓ | ✓ | ✓ |
| Soumissions | ✗ | ✓ | ✓ |
| Utilisateurs | ✗ | ✗ | ✓ |
| Classe | ✗ | ✓ | ✓ |
| Journal d'audit | ✗ | ✗ | ✓ |
| Paramètres | ✓ | ✓ | ✓ |

---

## 5. PAGE-LEVEL DESIGN

### Login
- Cinematic graphite background, centered brand wordmark + DIGITAL LAB signature
- Minimal form with icon-adorned inputs, show/hide password
- Clear error messages, loading states
- Language + theme switches in top-right

### Student Dashboard
- Compact editorial welcome header
- TallyStrip: total assignments, submitted, late, average grade
- DeadlineRail: upcoming deadlines with status
- Assignment cards with status pill, deadline, upload/replace actions
- History section: submission files, grades, teacher feedback

### Teacher Dashboard
- TallyStrip: total students, assignments, submissions, missing
- Recent submissions list with student avatar, status, timestamp
- Assignments overview with submission counts
- Quick actions: review submissions, create assignment

### Assignment Detail
- Assignment meta (deadline, status, max size, allowed formats)
- File upload modal with progress
- Submission receipt on success
- File preview/download

### Submissions Review (Teacher/Admin)
- Search, filter by assignment, filter by status (all/submitted/reviewed/late/missing)
- Desktop table + mobile cards
- Missing submissions list
- ZIP download of selected submissions
- Submission detail modal: grade input, feedback editor, mark as reviewed

### User Management (Admin)
- Search, filter by role
- Create user (with temp password), bulk import from CSV
- Edit user, disable/enable, reset password
- Temp credentials display with copy action

### Class Management
- Single-class overview with member count
- Edit class name/description
- Delete class

### Audit Log
- Chronological activity table: date, action, actor, details
- Mobile card alternative

### Settings
- Profile: display name edit
- Security: password change
- Appearance: color identity (Graphite/Emerald), mode (Light/Dark/System), language (FR/AR)

---

## 6. SHARED COMPONENT SYSTEM

| Component | Purpose |
|-----------|---------|
| `TallyStrip` | Compact real-data statistics |
| `DeadlineRail` | Editorial deadline timeline |
| `StatusPill` | Unified status (French/Arabic) |
| `FileSpine` | File list with icons |
| `SubmissionReceipt` | Upload confirmation |
| `PageHeader` | Compact editorial page header |
| `Section` | Section wrapper with title/subtitle |
| `ListRow` | List item presentation |
| `DataTable` | Data table with sorting/filtering |
| `ConfirmDialog` | Confirmation modal |
| `SectionHeader` | Section title + action |
| `EmptyState` | Meaningful empty states |
| `ErrorState` | Error with retry |
| `LoadingState` | Cinematic spinner |
| `Skeleton*` | Loading placeholders |

---

## 7. RTL & ARABIC

- `dir="rtl"` / `lang="ar"` applied before first paint (inline script in index.html)
- Logical CSS properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`)
- No `left/right`, `ml/mr`, `pl/pr`, `text-left/right`
- Directional icons mirrored when appropriate
- Arabic typography: Noto Sans Arabic, +1px, line-height 1.65, no uppercase/tracking/italics
- Translation keys identical across FR and AR
- Missing-key handler: logs in dev, falls back to French in prod, never shows raw key

---

## 8. ACCESSIBILITY & EYE COMFORT

- WCAG AA contrast (4.5:1 body, 3:1 large text/UI)
- Focus-visible outlines (2px, ring color, 2px offset)
- Skip-to-content link
- Semantic HTML, ARIA labels
- `prefers-reduced-motion` respected
- Comfortable line heights (1.5–1.75), readable font sizes (14–16px body)
- No flashing, no pure black backgrounds, no pure white text everywhere
- Touch targets suitable for mobile

---

## 9. SECURITY & INTEGRITY

- Zero backend changes: Supabase auth, roles, RLS, storage, Edge Functions preserved
- No service-role key exposure
- No fake data, no fake statistics
- Username-based auth, forced first-login password change
- Private submissions bucket with signed URLs
- Admin Edge Function authorization preserved

---

## 10. RESPONSIVE STRATEGY

- Desktop: sidebar + top bar + centered main content
- Tablet: responsive grid, drawer where appropriate
- Mobile: top bar hamburger, drawer sidebar, bottom navigation
- No horizontal overflow, comfortable touch targets

---

## 11. NEXT STEPS (Phase 3–5)

The design direction is established and largely implemented. Remaining refinement opportunities:

1. **Motion choreography** — Page transitions, masked reveals, drawer interactions
2. **Typography scale** — More expressive display sizes for page titles
3. **Empty states** — More distinctive brand-aligned compositions
4. **Mobile layouts** — Dedicated mobile-specific designs beyond bottom nav
5. **Micro-interactions** — More refined hover/focus/pressed states

*Proceed to Phase 3 only after user review and approval of this design direction.*