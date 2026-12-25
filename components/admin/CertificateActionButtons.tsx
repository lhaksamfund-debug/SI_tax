'use client';

import { useState, useTransition } from 'react';
import {
  approveTaxCertificate,
  rejectTaxCertificate,
  getCertificateDownloadUrl,
  archiveTaxCertificate,
  restoreTaxCertificate,
} from '@/app/actions/approve-tax-certificate';

interface Props {
  id: string;
  status: 'pending' | 'approved' | 'rejected' | 'archived';
  monthlyAmount: number | string;
  pdfStoragePath?: string | null;
}

export function CertificateActionButtons({
  id,
  status,
  monthlyAmount,
  pdfStoragePath,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editedAmount, setEditedAmount] = useState<string>(String(monthlyAmount));

  const parsedAmount = Number(editedAmount);
  const isAmountChanged = parsedAmount !== Number(monthlyAmount);

  const handleApprove = () => {
    if (!/^\d+$/.test(editedAmount.trim()) || parsedAmount < 50 || parsedAmount > 100000) {
      setError('Enter a valid amount (Nu. 50+)');
      return;
    }

    const yearlyTotal = (parsedAmount * 12).toLocaleString('en-US');
    const confirmMsg = isAmountChanged
      ? `You updated the monthly amount to Nu. ${parsedAmount.toLocaleString('en-US')} (1-year total: Nu. ${yearlyTotal}). Generate signed PDF and email the donor?`
      : `Confirm verified monthly amount of Nu. ${parsedAmount.toLocaleString('en-US')} (1-year total: Nu. ${yearlyTotal})? This will generate the signed PDF and email the donor.`;

    if (!window.confirm(confirmMsg)) return;

    setError(null);
    startTransition(async () => {
      const res = await approveTaxCertificate(
        id,
        isAmountChanged ? parsedAmount : undefined
      );
      if (!res.success) setError(res.error || 'Approval failed');
    });
  };

  const handleReject = () => {
    const ok = window.confirm(
      'Mark this request as rejected? No reference number will be used.'
    );
    if (!ok) return;

    setError(null);
    startTransition(async () => {
      const res = await rejectTaxCertificate(id);
      if (!res.success) setError(res.error || 'Rejection failed');
    });
  };

  const handleViewPdf = () => {
    if (!pdfStoragePath) return;
    startTransition(async () => {
      const res = await getCertificateDownloadUrl(pdfStoragePath);
      if (res.success && res.url) {
        window.open(res.url, '_blank');
      } else {
        setError(res.error || 'Unable to open PDF');
      }
    });
  };

  const handleArchive = () => {
    if (!window.confirm('Move this record to the Archive (Recycle Bin)?')) return;
    setError(null);
    startTransition(async () => {
      const res = await archiveTaxCertificate(id);
      if (!res.success) setError(res.error || 'Archive failed');
    });
  };

  const handleRestore = () => {
    setError(null);
    startTransition(async () => {
      const res = await restoreTaxCertificate(id);
      if (!res.success) setError(res.error || 'Restore failed');
    });
  };

  if (status === 'approved') {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={handleViewPdf}
          disabled={isPending || !pdfStoragePath}
          className="rounded border border-blue-600 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50"
        >
          {isPending ? 'Opening...' : 'View PDF'}
        </button>
        <button
          onClick={handleArchive}
          disabled={isPending}
          title="Move to Archive / Recycle Bin"
          className="rounded border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
        >
          Archive
        </button>
      </div>
    );
  }

  if (status === 'archived') {
    return (
      <div className="flex items-center gap-2">
        {pdfStoragePath && (
          <button
            onClick={handleViewPdf}
            disabled={isPending}
            className="rounded border border-blue-600 px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50"
          >
            PDF
          </button>
        )}
        <button
          onClick={handleRestore}
          disabled={isPending}
          className="rounded border border-emerald-600 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
        >
          Restore
        </button>
      </div>
    );
  }

  if (status === 'rejected') {
    return (
      <button
        onClick={handleArchive}
        disabled={isPending}
        className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100 disabled:opacity-50"
      >
        Archive
      </button>
    );
  }

  // Pending state: inline editable verified amount + Verify & Issue / Reject buttons
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded border border-gray-300 bg-gray-50 px-2 py-1">
          <span className="mr-1 text-xs text-gray-500">Nu.</span>
          <input
            type="text"
            inputMode="numeric"
            value={editedAmount}
            onChange={(e) => {
              setEditedAmount(e.target.value.replace(/\D/g, ''));
              setError(null);
            }}
            aria-label="Verified monthly amount"
            className={`w-16 bg-transparent font-mono text-xs font-semibold focus:outline-none ${
              isAmountChanged ? 'text-amber-700' : 'text-gray-900'
            }`}
          />
        </div>

        <button
          onClick={handleApprove}
          disabled={isPending}
          className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {isPending ? 'Generating...' : 'Verify & Issue'}
        </button>

        <button
          onClick={handleReject}
          disabled={isPending}
          className="rounded border border-red-300 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          Reject
        </button>
      </div>

      {isAmountChanged && !error && (
        <p className="mt-1 text-[11px] font-medium text-amber-700">
          Edited (1-yr total: Nu. {(parsedAmount * 12).toLocaleString('en-US')})
        </p>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
