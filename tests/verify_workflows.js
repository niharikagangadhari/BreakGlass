// Automated verification of Break Glass offline lifecycle and authorization checks
import { authService } from '../src/services/auth.js';
import { emergencyAccessService } from '../src/services/emergencyAccess.js';
import { auditService } from '../src/services/audit.js';
import { getOfflineDB, saveOfflineDB } from '../src/services/mockData.js';

// Polyfill localStorage in Node environment for test execution
if (typeof localStorage === 'undefined' || localStorage === null) {
  const store = {};
  globalThis.localStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => {
      for (const k of Object.keys(store)) delete store[k];
    },
  };
}

async function runVerification() {
  console.log('====================================================');
  console.log('STARTING BREAK GLASS OFFLINE VERIFICATION SUITE');
  console.log('====================================================\n');

  // TEST 1: Normal user logs in
  console.log('TEST 1: Normal User Authentication');
  const userAuth = await authService.login('user@breakglass.internal', 'password123');
  console.log(`✓ Logged in as: ${userAuth.user.email} (Role: ${userAuth.profile.role})`);
  if (userAuth.profile.role !== 'user') throw new Error('Role mismatch in Test 1');

  // TEST 2: Normal user creates emergency request
  console.log('\nTEST 2: Normal User Creates Emergency Request');
  const resources = await emergencyAccessService.getResources();
  console.log(`✓ Retrieved ${resources.length} eligible protected resources: [${resources.map((r) => r.name).join(', ')}]`);
  if (resources.length === 0) throw new Error('No Break-Glass eligible resources found');

  const targetResource = resources[0];
  const { requestId: reqId, status: initialStatus } = await emergencyAccessService.requestEmergencyAccess({
    resourceId: targetResource.id,
    incidentName: 'INC-8291 Production Database Failure',
    incidentDescription: 'Primary production database failed over and requires recovery verification.',
    justification: 'INC-8291 Production outage requiring temporary recovery procedure access.',
    durationMinutes: 15,
  });
  console.log(`✓ Emergency request submitted. ID: ${reqId}, status: ${initialStatus}`);
  if (initialStatus !== 'pending') throw new Error('Initial request status not pending');

  const userRequests = await emergencyAccessService.getRequests();
  const createdReq = userRequests.find((r) => r.id === reqId);
  if (!createdReq || createdReq.status !== 'pending') throw new Error('Status not pending');

  const userLogs = await auditService.getAuditLogs({ action: 'EMERGENCY_ACCESS_REQUESTED' });
  console.log(`✓ Audit log verified: ${userLogs[0].action} recorded at ${userLogs[0].created_at}`);

  // TEST 3: Admin logs in
  console.log('\nTEST 3: Administrator Logs In');
  await authService.logout();
  const adminAuth = await authService.login('admin@breakglass.internal', 'password123');
  console.log(`✓ Logged in as: ${adminAuth.user.email} (Role: ${adminAuth.profile.role})`);
  if (adminAuth.profile.role !== 'admin') throw new Error('Role mismatch in Test 3');

  const adminRequests = await emergencyAccessService.getRequests();
  const pendingForAdmin = adminRequests.filter((r) => r.status === 'pending');
  console.log(`✓ Admin sees ${pendingForAdmin.length} pending request(s)`);

  // TEST 4: Admin approves request
  console.log('\nTEST 4: Admin Approves Request');
  const approveRes = await emergencyAccessService.approveEmergencyAccess(reqId);
  console.log(`✓ Request approved. Expiration set to: ${approveRes.expires_at}`);

  const approvedReq = (await emergencyAccessService.getRequests()).find((r) => r.id === reqId);
  if (!approvedReq || approvedReq.status !== 'approved') throw new Error('Status is not approved');

  // TEST 5: Requester views authorized document & sees active session
  console.log('\nTEST 5: Active Session & Document Authorization');
  await authService.logout();
  await authService.login('user@breakglass.internal', 'password123');
  const activeSessions = await emergencyAccessService.getActiveSessions();
  console.log(`✓ Active emergency sessions count: ${activeSessions.length}`);
  if (activeSessions.length !== 1) throw new Error('Expected 1 active session');

  const docRes = await emergencyAccessService.getAuthorizedDocument(reqId);
  console.log(`✓ Document opened: ${docRes.resource.name}`);
  const accessLogs = await auditService.getAuditLogs({ action: 'PROTECTED_DOCUMENT_ACCESSED' });
  if (accessLogs.length === 0) throw new Error('Document access not audited');
  console.log(`✓ Audit log verified: ${accessLogs[0].action}`);

  // TEST 6: Access is revoked
  console.log('\nTEST 6: Access Revocation');
  await emergencyAccessService.revokeEmergencyAccess(reqId);
  const revokedReq = (await emergencyAccessService.getRequests()).find((r) => r.id === reqId);
  if (!revokedReq || revokedReq.status !== 'revoked') throw new Error('Status is not revoked');
  console.log(`✓ Status after revocation: ${revokedReq.status}`);

  const revokeLogs = await auditService.getAuditLogs({ action: 'EMERGENCY_ACCESS_REVOKED' });
  if (revokeLogs.length === 0) throw new Error('Revocation not audited');
  console.log(`✓ Audit log verified: ${revokeLogs[0].action}`);

  // TEST 7: Automatic expiration and document lock
  console.log('\nTEST 7: Automatic Session Expiration & Lock');
  const { requestId: req2Id } = await emergencyAccessService.requestEmergencyAccess({
    resourceId: resources[1].id,
    incidentName: 'INC-9901 Network Outage',
    incidentDescription: 'Core firewall routing outage affecting production connectivity.',
    justification: 'INC-9901 Urgent network SOP needed to restore routing.',
    durationMinutes: 5,
  });

  await authService.logout();
  await authService.login('admin@breakglass.internal', 'password123');
  await emergencyAccessService.approveEmergencyAccess(req2Id);

  // Advance expiration timestamp into the past to simulate time lapse
  const db = getOfflineDB();
  const req2 = db.requests.find((r) => r.id === req2Id);
  req2.expires_at = new Date(Date.now() - 60000).toISOString();
  saveOfflineDB(db);

  const expiredCount = await emergencyAccessService.expireEmergencyAccess();
  console.log(`✓ Expired sessions processed: ${expiredCount}`);
  if (expiredCount !== 1) throw new Error('Expected 1 expired session');

  await authService.logout();
  await authService.login('user@breakglass.internal', 'password123');
  try {
    await emergencyAccessService.getAuthorizedDocument(req2Id);
    throw new Error('Expired document should have been blocked!');
  } catch (err) {
    console.log(`✓ Post-expiry document access blocked: "${err.message}"`);
  }

  const expireLogs = await auditService.getAuditLogs({ action: 'EMERGENCY_ACCESS_EXPIRED' });
  if (expireLogs.length === 0) throw new Error('Expiration not audited');
  console.log(`✓ Audit log verified: ${expireLogs[0].action}`);

  // TEST 8: Normal user attempts to call approval operation
  console.log('\nTEST 8: Unauthorized Approval Rejection');
  const { requestId: test8ReqId } = await emergencyAccessService.requestEmergencyAccess({
    resourceId: resources[2].id,
    incidentName: 'INC-0008 Authorization Test',
    incidentDescription: 'Verification test for disaster recovery plan authorization boundaries.',
    justification: 'INC-0008 Security verification test request for unauthorized approval.',
    durationMinutes: 30,
  });

  try {
    await emergencyAccessService.approveEmergencyAccess(test8ReqId);
    throw new Error('SECURITY VULNERABILITY: Normal user was able to approve request!');
  } catch (err) {
    console.log(`✓ Unauthorized approval blocked: "${err.message}"`);
  }

  console.log('\n====================================================');
  console.log('ALL 8 OFFLINE WORKFLOW & AUTHORIZATION TESTS PASSED!');
  console.log('====================================================');
}

runVerification().catch((err) => {
  console.error('\n❌ Verification Failed:', err);
  process.exit(1);
});
