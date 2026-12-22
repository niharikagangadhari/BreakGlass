/**
 * Standalone offline database simulation for Break Glass.
 * Phase 1 keeps the storage adapter simple; IndexedDB can replace this
 * adapter later without changing the application workflow.
 */

const STORAGE_KEY = 'breakglass_offline_db_v2';

const INITIAL_RESOURCES = [
  {
    id: 'doc-001',
    name: 'Database Recovery Procedure',
    description: 'Production database recovery, backup restoration, failover and rollback procedures.',
    category: 'Infrastructure',
    sensitivity_level: 'critical',
    emergency_only: true,
    break_glass_enabled: true,
    keywords: ['database', 'recovery', 'backup', 'restore', 'failover', 'server', 'production'],
    document_content: 'CONFIDENTIAL\nDatabase Recovery Procedure\n\n1. Verify database service state.\n2. Identify the latest verified backup.\n3. Follow the approved restoration and failover procedure.\n4. Record all recovery actions in the incident log.',
    created_at: new Date(Date.now() - 86400000 * 30).toISOString()
  },
  {
    id: 'doc-002',
    name: 'Network Incident Response SOP',
    description: 'Procedures for network outages, routing failures, firewall incidents and connectivity restoration.',
    category: 'Security',
    sensitivity_level: 'high',
    emergency_only: true,
    break_glass_enabled: true,
    keywords: ['network', 'incident', 'firewall', 'routing', 'connectivity', 'outage', 'security'],
    document_content: 'CONFIDENTIAL\nNetwork Incident Response SOP\n\nFollow the approved network isolation, diagnosis and restoration sequence.',
    created_at: new Date(Date.now() - 86400000 * 28).toISOString()
  },
  {
    id: 'doc-003',
    name: 'Disaster Recovery Plan',
    description: 'Business continuity and disaster recovery procedures for major service disruptions.',
    category: 'Continuity',
    sensitivity_level: 'critical',
    emergency_only: true,
    break_glass_enabled: true,
    keywords: ['disaster', 'recovery', 'continuity', 'backup', 'outage', 'failover', 'critical'],
    document_content: 'CONFIDENTIAL\nDisaster Recovery Plan\n\nActivate the appropriate recovery tier and coordinate service restoration.',
    created_at: new Date(Date.now() - 86400000 * 25).toISOString()
  },
  {
    id: 'doc-004',
    name: 'Employee Holiday Calendar',
    description: 'Internal employee holiday and leave calendar. Not an incident-response document.',
    category: 'HR',
    sensitivity_level: 'high',
    emergency_only: true,
    break_glass_enabled: false,
    keywords: ['employee', 'holiday', 'leave', 'hr', 'calendar'],
    document_content: 'CONFIDENTIAL\nEmployee Holiday Calendar\n\nInternal HR calendar.',
    created_at: new Date(Date.now() - 86400000 * 20).toISOString()
  },
  {
    id: 'doc-005',
    name: 'Emergency Contact Directory',
    description: 'Authorized emergency contacts for infrastructure, security and operations teams.',
    category: 'Operations',
    sensitivity_level: 'high',
    emergency_only: true,
    break_glass_enabled: true,
    keywords: ['emergency', 'contact', 'security', 'operations', 'infrastructure', 'on-call'],
    document_content: 'CONFIDENTIAL\nEmergency Contact Directory\n\nUse only for authorized emergency escalation.',
    created_at: new Date(Date.now() - 86400000 * 18).toISOString()
  }
];

const INITIAL_USERS = [
  { id: 'usr-admin-01', email: 'admin@breakglass.internal', password: 'password123', full_name: 'Dr. Sarah Connor (Admin)', role: 'admin', created_at: new Date(Date.now() - 86400000 * 60).toISOString() },
  { id: 'usr-operator-01', email: 'operator@breakglass.internal', password: 'password123', full_name: 'Alex Vance (Security Operator)', role: 'operator', created_at: new Date(Date.now() - 86400000 * 45).toISOString() },
  { id: 'usr-user-01', email: 'user@breakglass.internal', password: 'password123', full_name: 'David Lightman (On-Call Engineer)', role: 'user', created_at: new Date(Date.now() - 86400000 * 20).toISOString() }
];

function createInitialDB() {
  return {
    users: INITIAL_USERS,
    resources: INITIAL_RESOURCES,
    requests: [],
    notifications: [],
    audit_logs: [{
      id: 'audit-init-01',
      user_id: 'usr-admin-01',
      action: 'SYSTEM_BOOTSTRAP',
      resource_id: null,
      emergency_request_id: null,
      details: { message: 'Offline security policies, protected documents and access matrix loaded.' },
      created_at: new Date(Date.now() - 86400000 * 5).toISOString()
    }]
  };
}

function formatStorageError(err, action) {
  if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
    return new Error(
      `Browser storage is full — could not ${action}. Clear old browser data or free up disk space and try again.`
    );
  }
  return new Error(
    `Browser storage is unavailable — could not ${action}. Check that storage is enabled in this browser.`
  );
}

function readRawStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    throw formatStorageError(err, 'read offline data');
  }
}

function writeRawStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    throw formatStorageError(err, 'save offline data');
  }
}

function removeRawStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    throw formatStorageError(err, 'reset offline data');
  }
}

export function getOfflineDB() {
  const raw = readRawStorage(STORAGE_KEY);
  if (raw) {
    try {
      const db = JSON.parse(raw);
      if (!db || typeof db !== 'object' || !Array.isArray(db.users)) {
        throw new Error('Offline database structure is invalid.');
      }
      db.notifications ||= [];
      db.requests ||= [];
      db.audit_logs ||= [];
      db.resources = (db.resources || []).map((resource) => {
        if (typeof resource.break_glass_enabled === 'boolean') {
          return resource;
        }
        return {
          ...resource,
          break_glass_enabled: Boolean(resource.emergency_only) && resource.id !== 'doc-004',
        };
      });
      return db;
    } catch (parseErr) {
      // Preserve the unreadable payload before re-initializing so data is never silently discarded.
      const backupKey = `${STORAGE_KEY}_corrupt_backup_${Date.now()}`;
      try {
        localStorage.setItem(backupKey, raw);
      } catch {
        // Ignore backup failure if storage is completely full or blocked.
      }
      console.error(
        `Offline database could not be parsed (${parseErr.message}). Raw data backed up to "${backupKey}" where possible.`
      );
      const recovered = createInitialDB();
      recovered.audit_logs.unshift({
        id: `audit-recover-${Date.now()}`,
        user_id: 'usr-admin-01',
        action: 'STORAGE_CORRUPTION_RECOVERED',
        resource_id: null,
        emergency_request_id: null,
        details: {
          message: 'Unreadable local offline database was backed up and re-initialized.',
          backup_key: backupKey,
        },
        created_at: new Date().toISOString(),
      });
      writeRawStorage(STORAGE_KEY, JSON.stringify(recovered));
      return recovered;
    }
  }

  const initial = createInitialDB();
  writeRawStorage(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

export function saveOfflineDB(data) {
  writeRawStorage(STORAGE_KEY, JSON.stringify(data));
}

export function resetOfflineDB() {
  removeRawStorage(STORAGE_KEY);
  return getOfflineDB();
}
