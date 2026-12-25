import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { CertificateActionButtons } from '@/components/admin/CertificateActionButtons';
import { LogoutButton } from '@/components/admin/LogoutButton';
export const dynamic = 'force-dynamic';

export default async function AdminTaxCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status: filterStatus = 'pending' } = await searchParams;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } }
  );

  // 1. Protect route: redirect to login if not authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login');
  }

  // 2. Fetch all status values to compute live tab counts + filtered rows in parallel
  let listQuery = supabase
    .from('tax_certificates')
    .select('*')
    .order('created_at', { ascending: false });

  if (filterStatus !== 'all') {
    listQuery = listQuery.eq('status', filterStatus);
  }

  const [{ data: allStatuses }, { data: requests, error }] = await Promise.all([
    supabase.from('tax_certificates').select('status'),
    listQuery,
  ]);

  // 3. Tally counts per status
  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    archived: 0,
    all: allStatuses?.length || 0,
  };

  allStatuses?.forEach((row) => {
    const s = row.status as keyof typeof counts;
    if (s in counts && s !== 'all') {
      counts[s] += 1;
    }
  });

  const tabs = [
    {
      key: 'pending',
      label: 'Pending',
      count: counts.pending,
      shortTag: 'Pending',
      badgeClass: 'bg-red-100 text-red-700',
    },
    {
      key: 'approved',
      label: 'Approved',
      count: counts.approved,
      shortTag: 'Apvd',
      badgeClass: 'bg-emerald-100 text-emerald-700',
    },
    {
      key: 'rejected',
      label: 'Rejected',
      count: counts.rejected,
      shortTag: 'Rej',
      badgeClass: 'bg-rose-100 text-rose-700',
    },
    {
      key: 'archived',
      label: 'Archive / Bin',
      count: counts.archived,
      shortTag: 'Arch',
      badgeClass: 'bg-slate-200 text-slate-700',
    },
    {
      key: 'all',
      label: 'All',
      count: counts.all,
      shortTag: 'All',
      badgeClass: 'bg-blue-100 text-blue-700',
    },
  ] as const;
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Official Navigation Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <img
              src="/images/lhaksam-logo.png"
              alt="Lhak-Sam Logo"
              className="h-11 w-11 rounded-full border border-slate-200 object-contain p-0.5"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Lhak-Sam (BNP+)
                </span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  Secretariat Portal
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Bhutan Network of People Living with HIV/AIDS • Tax Exemption Desk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden text-xs font-medium text-slate-600 hover:text-[#093C5D] sm:inline-block"
            >
              Public Donor Form ↗
            </Link>
            <span className="hidden rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600 md:inline-block">
              {user.email}
            </span>
            <LogoutButton />
          </div>

        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Clean Welcome & Photo Banner */}
        <section
          data-animate
          className="card-hover mb-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-3">
            <div className="flex flex-col justify-between p-6 md:col-span-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Standing Instruction Verification • Period 2026
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">
                  Tax Exemption Certificate Requests
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                  Cross-check Bank of Bhutan (BoB) standing instruction records on your local computer, adjust the verified monthly amount if needed, and issue signed PDF certificates.
                </p>
              </div>

              {/* Quick Summary Strip */}
              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-slate-600">Awaiting Action:</span>
                  <strong className="text-red-700">{counts.pending} Pending</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-slate-600">Issued Certificates:</span>
                  <strong className="text-emerald-700">{counts.approved} Approved</strong>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  <span className="text-slate-600">Archived:</span>
                  <strong className="text-slate-700">{counts.archived} Records</strong>
                </div>
              </div>
            </div>

            {/* Right Visual Photo Panel */}
            <div className="relative hidden min-h-[175px] overflow-hidden bg-[#093C5D] md:block">
              <img
                src="/images/slide-1.jpg"
                alt="Lhak-Sam Community Support"
                className="h-full w-full object-cover opacity-70"
              />
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#093C5D]/95 via-[#093C5D]/40 to-transparent p-5 text-white">
                <p className="text-xs font-medium text-amber-200">
                  CSOA/PBO-10 • Tax Exempt: LAX-00012
                </p>
                <p className="mt-0.5 text-sm font-semibold">
                  Supporting Communities Across Bhutan
                </p>
              </div>
            </div>

          </div>
        </section>

        {/* Controls Row: Tabs with Bracket Notification Badges + Bulk ZIP Export */}
        <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
            {tabs.map((tab) => {
              const isActive = filterStatus === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={`/admin/tax-certificates?status=${tab.key}`}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      tab.key === 'pending' && tab.count > 0
                        ? 'bg-red-600 text-white'
                        : tab.badgeClass
                    }`}
                  >
                    ({tab.count} {tab.shortTag})
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Bulk ZIP Export Button */}
          <a
            href={`/api/admin/export-certificates?status=${
              filterStatus === 'archived' ? 'archived' : 'approved'
            }`}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-sm hover:bg-blue-50"
          >
            <span>Download ZIP ({filterStatus === 'archived' ? 'Archived' : 'Approved'})</span>
          </a>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Error loading requests: {error.message}
          </div>
        )}
        {/* Data Table */}
        <div
          data-animate
          data-animate-delay="1"
          className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Applied Date</th>
                <th className="px-4 py-3.5">Donor Name</th>
                <th className="px-4 py-3.5">CID Number</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5">BoB Account No.</th>
                <th className="px-4 py-3.5">Monthly (Nu.)</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Status / Ref No.</th>
                <th className="px-4 py-3.5">Verify &amp; Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {!requests || requests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    No {filterStatus !== 'all' ? filterStatus : ''} certificate requests found.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {new Date(req.created_at).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                      {req.salutation} {req.full_name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-700">
                      {req.cid_number}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-700">
                      {req.phone_number || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                      {req.bob_account_number ? (
                        <span className="font-semibold text-blue-900">
                          {req.bob_account_number}
                        </span>
                      ) : (
                        <span className="font-sans text-xs italic text-slate-400">
                          Not provided
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                      Nu. {Number(req.monthly_amount).toLocaleString('en-US')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {req.email}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {req.status === 'approved' ? (
                        <div>
                          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            Approved
                          </span>
                          <div className="mt-0.5 font-mono text-xs text-slate-600">
                            {req.ref_number}
                          </div>
                        </div>
                      ) : req.status === 'rejected' ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                          Rejected
                        </span>
                      ) : req.status === 'archived' ? (
                        <div>
                          <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            Archived
                          </span>
                          {req.ref_number && (
                            <div className="mt-0.5 font-mono text-xs text-slate-500">
                              {req.ref_number}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Pending Verification
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <CertificateActionButtons
                        id={req.id}
                        status={req.status}
                        monthlyAmount={req.monthly_amount}
                        pdfStoragePath={req.pdf_storage_path}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Official Clean Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/lhaksam-logo.png"
              alt="Lhak-Sam"
              className="h-6 w-6 rounded-full object-contain"
            />
            <span>
              <strong className="text-slate-700">Lhak-Sam (BNP+)</strong> • CSOA Reg. No.: CSOA/PBO-10 • Tax Exempt No.: LAX-00012
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>Tel: 02-3337687</span>
            <a
              href="http://lhaksam.org.bt"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline"
            >
              lhaksam.org.bt
            </a>
            <a
              href="mailto:lhaksamfund@gmail.com"
              className="text-blue-600 hover:underline"
            >
              lhaksamfund@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
