# 🔐 Break Glass

> **Emergency access to protected organizational documents — controlled, temporary, auditable, and offline-first.**

Break Glass is an offline-first emergency document access system designed for situations where authorized personnel need temporary access to sensitive organizational documents during critical incidents.

Instead of giving users permanent access to protected resources, the system follows a controlled **request → review → approval → temporary access → automatic expiration** workflow.

---

## 🚨 Problem Statement

During emergencies such as infrastructure failures, security incidents, network outages, or disaster recovery situations, authorized personnel may need access to sensitive documents that are normally restricted.

Traditional access-control systems can create two problems:

- Permanent access may expose sensitive information unnecessarily.
- Emergency access may be difficult to obtain quickly when normal processes are unavailable.

**Break Glass** addresses this by providing a controlled emergency access mechanism where access is granted only after administrative approval and automatically expires after a specified period.

---

## 💡 Solution

Break Glass provides a secure emergency-access workflow:

```text
User
  │
  ▼
Submit Emergency Request
  │
  │ Incident Name
  │ Incident Description
  │ Protected Document
  │ Justification
  │ Access Duration
  ▼
Admin Review
  │
  ├───────────────┐
  ▼               ▼
Approve          Reject
  │
  ▼
Temporary Access
  │
  ▼
Protected Document
  │
  ▼
Automatic Expiration
  │
  ▼
Access Locked
  │
  ▼
Audit Trail

Every emergency access request is reviewed by an administrator. Relevance analysis can provide supporting information, but it does not automatically reject requests.

✨ Key Features
👤 User Authentication
Offline authentication support
Role-based access
User and administrator accounts
Persistent local session
Logout functionality
Demo Accounts
Role	Email	Password
Administrator	admin@breakglass.internal	password123
Security Operator	operator@breakglass.internal	password123
User	user@breakglass.internal	password123

These credentials are for the local development/demo environment only.

🚨 Emergency Access Requests

Users can submit an emergency access request containing:

Incident Name
Incident Description
Protected Document
Justification
Requested Access Duration

Supported durations:

5 minutes
15 minutes
30 minutes
60 minutes
👨‍💼 Administrator Review

Administrators can review pending emergency requests and:

View incident details
View requesting user
View requested document
Review justification
Approve requests
Reject requests with a reason

Administrators do not use the normal user-facing emergency request workflow.

📄 Protected Documents

Administrators can manage protected resources and control whether a document is eligible for Break Glass access.

Documents can be:

Added
Updated
Enabled for emergency access
Disabled from emergency access
Deleted
Searched and managed from the administrative interface

Only documents enabled for Break Glass access are available to users when submitting an emergency request.

⏱️ Temporary Access

Approved emergency requests create a temporary access session.

The system records:

Approved At
Approved By
Expiration Time
Requested Duration

Access is automatically considered expired when the expiration time is reached.

The expiration timestamp is treated as the authoritative source rather than relying only on the frontend countdown.

🔒 Automatic Document Locking

When an emergency access session expires:

Active Session
      ↓
Expiration
      ↓
Document Locked
      ↓
Access Denied

The user can no longer open the protected document through the expired session.

📋 Audit Trail

Important security actions are recorded in the audit trail, including events such as:

Emergency access requested
Emergency access approved
Emergency access rejected
Protected document accessed
Emergency access revoked
Emergency access expired
System initialization

This provides traceability for emergency document access.

📴 Offline-First Architecture

One of the main goals of Break Glass is to keep the core workflow functional without an internet connection.

The current offline architecture uses local browser storage:

React Application
       │
       ▼
Service Layer
       │
       ▼
Offline Database
       │
       ▼
LocalStorage

The offline database contains:

Users
Resources
Emergency Requests
Notifications
Audit Logs

This allows the core prototype to operate without requiring an active Supabase connection.

🌐 Progressive Web App

Break Glass is designed with Progressive Web App (PWA) support in mind.

The PWA approach is intended to provide:

Installability
Standalone application experience
Offline application availability
Cached application resources
Desktop and mobile accessibility

PWA functionality and real document-file storage can be extended as later development phases.

🏗️ Technology Stack
Frontend
React
JavaScript
Vite
React Router
Lucide React
Authentication & Data
Offline local authentication
LocalStorage-based offline database
Supabase integration architecture
Planned / Extendable
IndexedDB for larger offline document storage
PWA service worker
Real document upload
Secure remote document storage
Production deployment
📁 Project Structure
src/
│
├── components/
│   ├── Sidebar.jsx
│   ├── SessionCard.jsx
│   └── ...
│
├── hooks/
│   ├── useAuth.js
│   ├── useEmergencyRequests.js
│   └── ...
│
├── pages/
│   ├── Dashboard.jsx
│   ├── EmergencyAccess.jsx
│   ├── ActiveSessions.jsx
│   ├── AdminDashboard.jsx
│   ├── ProtectedDocuments.jsx
│   └── ...
│
├── services/
│   ├── auth.js
│   ├── emergencyAccess.js
│   ├── mockData.js
│   └── supabase.js
│
├── utils/
│   ├── permissions.js
│   └── ...
│
└── App.jsx
🔐 Access Control Model

Break Glass uses role-based access control.

User

Can:

Submit emergency requests
View their requests
View their active emergency sessions
Access documents only through approved requests
View relevant audit information
Operator

Can:

Review emergency requests
Approve requests
Reject requests
Revoke emergency access
Manage protected resources where permitted
Administrator

Can:

Review emergency requests
Approve/reject requests
Manage protected documents
Manage users
View audit information
Manage administrative functions

Administrators do not submit normal emergency access requests.

🛡️ Security Workflow

A document cannot simply be opened because it exists in the local resource database.

The emergency-access workflow verifies:

Is the user authenticated?
        ↓
Does the request exist?
        ↓
Does the request belong to the user?
        ↓
Is the request approved?
        ↓
Has the request expired?
        ↓
Does the protected resource exist?
        ↓
       YES
        ↓
Grant document access

If any authorization requirement fails, document access is denied.

🧪 Testing the Offline Workflow

To test the complete system:

1. Start the development server
npm install
npm run dev
2. Login as a normal user
Email: user@breakglass.internal
Password: password123
3. Submit an emergency request

Provide:

Incident Name
Incident Description
Protected Document
Justification
Access Duration
4. Logout
5. Login as administrator
Email: admin@breakglass.internal
Password: password123
6. Open the Admin Console

Review the pending emergency request.

7. Approve the request
8. Login as the user again

Open:

Active Sessions
9. Open the authorized document
10. Wait for expiration

Verify that the document becomes locked after the session expires.

📴 Testing Offline Behavior (Production Build)

The production build generates a Workbox service worker (`dist/sw.js`) via `vite-plugin-pwa`, registered manually by `src/components/PWAUpdatePrompt.jsx` (using `registerType: 'prompt'` so active emergency sessions are never reloaded automatically). Private Supabase API responses are **not** cached in the service worker.

### 7-Step Manual Offline Verification Checklist

1. **Load online**
   ```bash
   npm install
   npm run build
   npm run preview
   ```
   Open the preview URL (default `http://localhost:4173/`) in a Chromium-based browser while online.

2. **Wait for offline-ready**
   - In DevTools → **Application → Service Workers**, confirm `sw.js` is **activated and running**.
   - Confirm the toast `"Application cached — ready to work offline"` appears.
   - Check **Cache Storage** to confirm the app shell (`index.html`, JS, CSS, local `@fontsource` fonts, PNG icons, and `offline.html`) is precached, and that no Supabase API cache exists.

3. **Disconnect & reload**
   - In DevTools → **Network**, set throttling to **Offline** (or disconnect your network).
   - Confirm the header badge shows **Offline** and the bottom banner explains the active mode (device-local storage in Offline Mode, or connectivity required in Supabase Online Mode).
   - Reload `/` and navigate directly to `/login`, `/dashboard`, `/emergency-access`, `/active-sessions`, `/audit-logs`, `/admin`, and `/protected-documents`.

4. **Sign in offline** *(Offline Mode — when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not configured)*
   - On `/login`, confirm the **Offline Mode · Stored on this device only** notice is visible.
   - Sign in using the local demo account `user@breakglass.internal` / `password123`.

5. **Submit & review a request**
   - Submit an emergency access request with an incident name, description, protected document, justification, and duration.
   - Sign out, sign in as `admin@breakglass.internal` or `operator@breakglass.internal` (`password123`), open `/admin`, and approve or reject the request.
   - Reload or close and reopen the browser tab to confirm the saved request and decision persist.

6. **Verify access, expiry, revocation, and audit history**
   - Sign back in as `user@breakglass.internal`, open **Active Sessions**, and open the approved document.
   - Verify manual revocation immediately removes the active session and locks document access.
   - For expiry, wait past `expires_at` (or set a stored request's `expires_at` in `localStorage` to a past timestamp while offline, then reload) and verify the session moves to `expired`, cannot be opened or revoked, and cannot appear active on next launch.
   - Check **Audit Trail** for `EMERGENCY_ACCESS_REQUESTED`, approval/rejection, `PROTECTED_DOCUMENT_ACCESSED`, and `EMERGENCY_ACCESS_REVOKED` / `EMERGENCY_ACCESS_EXPIRED` entries.

7. **Reconnect and confirm sync messaging**
   - Restore network connectivity (DevTools → **Network → No throttling**).
   - Confirm the header switches back to **Online** and the reconnect toast states plainly that **local Offline Mode records stay on this device and do not automatically sync** (or, in Online Mode, that failed Supabase actions were not queued).

**Expected Results**
- Cached pages, routes, local Inter / JetBrains Mono fonts, and icons load offline without network errors.
- In Offline Mode (`localStorage` key `breakglass_offline_db_v2`), requests, decisions, temporary access, expiry, revocation, and audit logs persist across reloads on the same device.
- When a new build is deployed, the prompt shows `"A new version of Break Glass is available."` with manual **Reload now** / **Later** buttons.

**Limitations & Known Schema Gaps**
- The device must visit the app online at least once so the service worker can cache the app shell and assets.
- **Device-local storage only**: Offline Mode uses unencrypted browser `localStorage` (`breakglass_offline_db_v2`). Offline requests and approvals are **not visible** to users or operators on other disconnected devices, do **not** automatically sync on reconnect, and are **not tamper-proof or production-secure** for real industrial emergency operations.
- **Online Mode (`supabase/schema.sql`) mismatches**:
  - `protected_resources` in `schema.sql` lacks `break_glass_enabled`, `storage_path`, `document_type`, and `'low'`/`'medium'` sensitivity values.
  - RLS policy `resources_write_admin_only` restricts resource writes to `admin`, while the UI treats `operator` and `admin` as allowed.
  - `emergency_requests` lacks `incident_name`, `incident_description`, `relevance_score`, `relevance_threshold`, `relevance_decision`, and `matched_keywords`; `request_emergency_access` accepts 3 arguments instead of the incident-aware payload, so submission is explicitly disabled in Online Mode.
  - `getAuthorizedDocument` has no Supabase Storage or `document_content` backend wired yet, so document viewing is unavailable in Online Mode.
  - PostgREST joins in the service layer reference `profiles` FKs, while `schema.sql` defines FKs to `auth.users(id)`.
- In Online Mode, failed server requests display an explicit error and **never** silently fall back to local storage.

⚙️ Environment Configuration

Supabase configuration can be supplied through environment variables when remote functionality is enabled.

Example:

VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

For the offline prototype, Supabase configuration is not required.

Never commit real secrets or private credentials to a public repository.

🚧 Current Development Status
Implemented
 Offline authentication (demo/local accounts)
 Role-based access (user / operator / admin)
 Emergency access requests & incident details
 Protected resource selection & management
 Administrative request review (approve / reject)
 Temporary access duration & expiration lock (including cold-start expiry)
 Session revocation & audit logging
 Offline local database with storage error handling
 PWA service worker & offline app-shell caching (no private API caching)
 Manual update prompt (session-safe) & online/offline status UI
Planned
 Actual document file upload & Supabase Storage integration
 IndexedDB-based document storage (if large binary files are added)
 Upgraded Supabase schema/RPCs matching the incident-aware request payload
 Automatic cloud synchronization & conflict resolution
 Enhanced encryption, tamper-evident audit logs, and production deployment
🔮 Future Scope

Future versions of Break Glass can include:

Encrypted offline document storage
Hardware/device-based authentication
Multi-factor authentication
Digital signatures for approvals
Multi-level emergency authorization
Real organizational document repositories
Secure cloud synchronization
Detailed security analytics
Tamper-resistant audit logs
PWA installation and background synchronization
Enterprise identity-provider integration
🎯 Project Goals

Break Glass aims to provide a balance between:

Security
   +
Emergency Availability
   +
Accountability

The system ensures that sensitive documents remain restricted during normal operation while providing a controlled mechanism for authorized emergency access when required.

👩‍💻 Development

This project is currently being developed as an offline-first emergency access prototype.

The development strategy is:

Offline Core
     ↓
Security & Authorization
     ↓
Document File Storage
     ↓
PWA
     ↓
Production Backend
     ↓
Deployment