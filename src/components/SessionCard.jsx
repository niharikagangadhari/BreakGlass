import React, { useEffect, useState } from 'react';
import {
  Shield,
  Clock,
  User,
  FileText,
  X,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { emergencyAccessService } from '../services/emergencyAccess';

const formatDateTime = (date) => {
  if (!date) return '—';
  try {
    return new Date(date).toLocaleString();
  } catch {
    return '—';
  }
};

const getRemainingSeconds = (expiresAt) => {
  if (!expiresAt) return 0;
  const expirationTime = new Date(expiresAt).getTime();
  if (Number.isNaN(expirationTime)) return 0;
  return Math.max(0, Math.floor((expirationTime - Date.now()) / 1000));
};

const formatRemainingTime = (seconds) => {
  if (seconds <= 0) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

export function SessionCard({ session, onRevoke, canRevoke = true }) {
  const [secondsLeft, setSecondsLeft] = useState(getRemainingSeconds(session.expires_at));
  const [openingDocument, setOpeningDocument] = useState(false);
  const [documentData, setDocumentData] = useState(null);
  const [documentError, setDocumentError] = useState('');
  const [documentLocked, setDocumentLocked] = useState(false);

  // Countdown + automatic expiration lock
  useEffect(() => {
    const updateCountdown = () => {
      const remaining = getRemainingSeconds(session.expires_at);
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        setDocumentData(null);
        setDocumentLocked(true);
        setOpeningDocument(false);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [session.expires_at]);

  // Re-check expiration continuously while document modal is open
  useEffect(() => {
    if (!documentData) return;

    const checkDocumentExpiration = () => {
      if (getRemainingSeconds(session.expires_at) <= 0) {
        setDocumentData(null);
        setDocumentLocked(true);
        setDocumentError('Emergency document access has expired.');
      }
    };

    const interval = setInterval(checkDocumentExpiration, 1000);
    return () => clearInterval(interval);
  }, [documentData, session.expires_at]);

  const isExpired = secondsLeft <= 0;
  const sensitivity = session.sensitivity_level || session.resource_sensitivity || 'Protected';
  const isCritical = sensitivity.toLowerCase() === 'critical';
  const isExpiringSoon = secondsLeft > 0 && secondsLeft <= 60;

  const handleOpenDocument = async () => {
    if (isExpired || documentLocked) {
      setDocumentError('Emergency document access has expired.');
      setDocumentLocked(true);
      setDocumentData(null);
      return;
    }

    setOpeningDocument(true);
    setDocumentError('');

    try {
      const result = await emergencyAccessService.getAuthorizedDocument(session.id);
      if (!result?.request) {
        throw new Error('Unable to verify emergency access.');
      }
      if (!result.request.expires_at || new Date(result.request.expires_at) <= new Date()) {
        setDocumentData(null);
        setDocumentLocked(true);
        setDocumentError('Emergency document access has expired.');
        return;
      }
      setDocumentData(result);
      setDocumentLocked(false);
      setDocumentError('');
    } catch (error) {
      console.error('Unable to open protected document:', error);
      setDocumentData(null);
      const message = error?.message || 'Unable to open the protected document.';
      setDocumentError(message);

      if (
        message.toLowerCase().includes('expired') ||
        message.toLowerCase().includes('not available')
      ) {
        setDocumentLocked(true);
      }
    } finally {
      setOpeningDocument(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl border p-5 shadow-sm transition-colors ${
          isExpired
            ? 'border-slate-800 bg-slate-900/40'
            : isCritical
              ? 'border-red-500/40 bg-[#0B132B]'
              : 'border-emerald-500/30 bg-[#0B132B]'
        }`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                isExpired
                  ? 'border-slate-700 bg-slate-800/80 text-slate-400'
                  : isCritical
                    ? 'border-red-500/40 bg-red-600/15 text-red-400'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {isExpired ? <Lock className="h-5 w-5" /> : <Shield className="h-5 w-5" />}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isExpired ? 'Expired Break-Glass Session' : 'Active Break-Glass Session'}
                </span>

                {!isExpired && (
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      isCritical
                        ? 'border-red-500/30 bg-red-500/10 text-red-300'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    {sensitivity}
                  </span>
                )}
              </div>

              <h3 className="mt-1 truncate text-base font-bold text-white">
                {session.resource_name || 'Protected Document'}
              </h3>
            </div>
          </div>

          {/* Countdown */}
          <div
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-center ${
              isExpired
                ? 'border-slate-700 bg-slate-900 text-slate-400'
                : isExpiringSoon
                  ? 'border-red-500/40 bg-red-950/40 text-red-300'
                  : 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span className="font-mono text-lg font-extrabold tracking-tight">
                {formatRemainingTime(secondsLeft)}
              </span>
            </div>
            <span className="block text-[10px] uppercase tracking-wider opacity-75">
              {isExpired ? 'Expired' : 'Remaining'}
            </span>
          </div>
        </div>

        {/* Metadata */}
        <div className="mt-4 grid gap-2.5 text-xs text-slate-300 sm:grid-cols-2">
          <div className="flex items-center gap-2 min-w-0">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">
              <span className="text-slate-500">User:</span>{' '}
              <span className="font-medium text-slate-200">
                {session.user_email || session.user_name || 'Unknown'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">
              <span className="text-slate-500">Requested:</span>{' '}
              <span className="font-mono text-slate-300">
                {session.requested_at || session.created_at
                  ? formatDateTime(session.requested_at || session.created_at)
                  : '—'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <Shield className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">
              <span className="text-slate-500">Approved:</span>{' '}
              <span className="font-mono text-slate-300">
                {session.approved_at ? formatDateTime(session.approved_at) : '—'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">
              <span className="text-slate-500">Expires:</span>{' '}
              <span className="font-mono text-amber-300">
                {session.expires_at ? formatDateTime(session.expires_at) : '—'}
              </span>
            </span>
          </div>
        </div>

        {/* Justification */}
        {session.justification && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Operational Justification
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 italic">
              "{session.justification}"
            </p>
          </div>
        )}

        {/* Expiring Soon Warning */}
        {isExpiringSoon && !isExpired && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>This emergency access session expires in under a minute.</span>
          </div>
        )}

        {/* Expired Notice */}
        {isExpired && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
            <Lock className="h-4 w-4 shrink-0 text-slate-500" />
            <span>
              This emergency access session has expired. The protected document is locked.
            </span>
          </div>
        )}

        {/* Document Error */}
        {documentError && !documentLocked && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-950/20 p-3 text-xs text-red-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{documentError}</span>
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-800/80 pt-4">
          <button
            type="button"
            onClick={handleOpenDocument}
            disabled={openingDocument || isExpired || documentLocked}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              openingDocument || isExpired || documentLocked
                ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                : 'border border-emerald-500/40 bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            {documentLocked || isExpired ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span>DOCUMENT LOCKED</span>
              </>
            ) : (
              <>
                <FileText className="h-3.5 w-3.5" />
                <span>{openingDocument ? 'OPENING...' : 'OPEN DOCUMENT'}</span>
              </>
            )}
          </button>

          {canRevoke && !isExpired && onRevoke && (
            <button
              type="button"
              onClick={() => onRevoke(session)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-800/60 bg-red-950/30 px-4 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-900/40 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>Revoke Access</span>
            </button>
          )}
        </div>
      </div>

      {/* Protected Document Modal */}
      {documentData && !documentLocked && !isExpired && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0B132B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-600/15 text-red-400">
                  <Shield className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-white">
                    {documentData.resource?.name || session.resource_name || 'Protected Document'}
                  </h2>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-red-400">
                    Confidential • Temporary Emergency Access
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDocumentData(null);
                  setDocumentError('');
                }}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                aria-label="Close document"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Incident
                  </p>
                  <p className="mt-1 font-semibold text-white">
                    {documentData.request?.incident_name || session.incident_name || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Approved
                  </p>
                  <p className="mt-1 font-mono text-slate-200">
                    {documentData.request?.approved_at
                      ? formatDateTime(documentData.request.approved_at)
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Expires
                  </p>
                  <p className="mt-1 font-mono font-semibold text-amber-300">
                    {documentData.request?.expires_at
                      ? formatDateTime(documentData.request.expires_at)
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <FileText className="h-4 w-4 text-slate-400" />
                    <span>Protected Document Content</span>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-emerald-400">
                    {formatRemainingTime(secondsLeft)} LEFT
                  </span>
                </div>
                <div className="whitespace-pre-wrap p-6 font-mono text-xs leading-7 text-slate-200 sm:text-sm">
                  {documentData.resource?.document_content || 'No document content available.'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-800 bg-[#070C1E] px-6 py-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Lock className="h-3.5 w-3.5 text-slate-500" />
                <span>Access is temporary and automatically locks on expiry.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDocumentData(null);
                  setDocumentError('');
                }}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-700"
              >
                Close Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expired Lock Modal */}
      {documentLocked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0B132B] p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">Document Access Expired</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              The emergency access session has expired. This protected document is no longer
              accessible through this session.
            </p>
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-950/20 p-3 text-xs text-red-300">
              Access authorization is no longer valid.
            </div>
            <button
              type="button"
              onClick={() => {
                setDocumentLocked(false);
                setDocumentError('');
              }}
              className="mt-5 rounded-lg border border-slate-700 bg-slate-800 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default SessionCard;