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

  // 2. Fetch status & amount summaries + filtered rows in parallel
  let listQuery = supabase
    .from('tax_certificates')
    .select('*')
    .order('created_at', { ascending: false });

  if (filterStatus !== 'all') {
    listQuery = listQuery.eq('status', filterStatus);
  }

  const [{ data: allRecords }, { data: requests, error }] = await Promise.all([
    supabase.from('tax_certificates').select('status, monthly_amount'),
    listQuery,
  ]);

  // 3. Tally counts & total approved annual donation value
  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    archived: 0,
    all: allRecords?.length || 0,
  };
  let totalIssuedAnnualNu = 0;

  allRecords?.forEach((row) => {
    const s = row.status as keyof typeof counts;
    if (s in counts && s !== 'all') {
      counts[s] += 1;
    }
    if (row.status === 'approved' || row.status === 'archived') {
      totalIssuedAnnualNu += (Number(row.monthly_amount) || 0) * 12;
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
      badgeClass: 'bg-sky-100 text-[#093C5D]',
    },
  ] as const;
  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-[#E3ECF3] via-[#F7F9FB] to-[#EFECE6] text-slate-900">
      {/* Subtle Dragon Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-center bg-no-repeat opacity-[0.05]"
        style={{
          backgroundImage: "url('/images/dragon_background.png')",
          backgroundSize: 'min(780px, 85vw)',
        }}
      />

      {/* Top Official Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/images/lhaksam-logo.png"
              alt="Lhak-Sam Logo"
              className="h-10 w-10 rounded-full border border-[#093C5D]/20 object-contain p-0.5 sm:h-11 sm:w-11"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-[#093C5D]">
                  Lhak-Sam (BNP+)
                </span>
                <span className="rounded-full bg-[#093C5D] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  Secretariat Desk
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Tax Exemption Certificate Verification &amp; Issuance Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="hidden rounded-full border border-[#093C5D]/25 bg-[#F1F3F7] px-3.5 py-1.5 text-xs font-semibold text-[#093C5D] transition hover:bg-[#093C5D] hover:text-white sm:inline-block"
            >
              Public Donor Form
            </Link>
            <span className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 md:inline-block">
              {user.email}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {/* Modern Banner with 3-Photo Strip */}
        <section
          data-animate
          className="mb-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-[#093C5D] text-white shadow-sm"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
              <div>
                <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                  Standing Instruction Verification • Period 2026
                </span>
                <h1 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                  Tax Exemption Certificate Dashboard
                </h1>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-white/85 sm:text-sm">
                  Cross-check Bank of Bhutan (BoB) standing instruction statements, adjust the verified monthly amount inline if needed, and issue official signed &amp; sealed PDF certificates.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-white/80">
                <span className="rounded bg-white/10 px-2.5 py-1">
                  CSOA Reg.: <strong className="text-white">CSOA/PBO-10</strong>
                </span>
                <span className="rounded bg-white/10 px-2.5 py-1">
                  Tax Exempt No.: <strong className="text-white">LAX-00012</strong>
                </span>
              </div>
            </div>

            {/* 3-Photo Visual Strip */}
            <div className="grid grid-cols-3 gap-1 bg-[#062940] p-1.5 lg:col-span-5">
              <div className="relative min-h-[140px] overflow-hidden rounded-lg">
                <img
                  src="/images/slide-10.jpg"
                  alt="Lhak-Sam Outreach"
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
              </div>
              <div className="relative min-h-[140px] overflow-hidden rounded-lg">
                <img
                  src="/images/slide-11.jpg"
                  alt="Community Care"
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
              </div>
              <div className="relative min-h-[140px] overflow-hidden rounded-lg">
                <img
                  src="/images/slide-12.jpg"
                  alt="Advocacy & Support"
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4 KPI Summary Cards */}
        <section
          data-animate
          data-animate-delay="1"
          className="mb-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4"
        >
          <div className="card-hover rounded-xl border border-red-200/80 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Pending Action
            </p>
            <p className="mt-1 text-2xl font-bold text-red-700">{counts.pending}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Awaiting BoB verification</p>
          </div>

          <div className="card-hover rounded-xl border border-emerald-200/80 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Issued Certificates
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {counts.approved + counts.archived}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {counts.approved} active • {counts.archived} archived
            </p>
          </div>

          <div className="card-hover rounded-xl border border-sky-200/80 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Verified Annual Total
            </p>
            <p className="mt-1 text-2xl font-bold text-[#093C5D]">
              Nu. {totalIssuedAnnualNu.toLocaleString('en-US')}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">12-month certified sum</p>
          </div>

          <div className="card-hover rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total Submissions
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-800">{counts.all}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {counts.rejected} rejected requests
            </p>
          </div>
        </section>

        {/* Controls Row: Tabs with Bracket Notification Badges + Bulk ZIP Export */}
        <div className="mb-3 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            {tabs.map((tab) => {
              const isActive = filterStatus === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={`/admin/tax-certificates?status=${tab.key}`}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-[#093C5D] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#093C5D]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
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

          <a
            href={`/api/admin/export-certificates?status=${
              filterStatus === 'archived' ? 'archived' : 'approved'
            }`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#093C5D] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#0E527E]"
          >
            <span>Download ZIP ({filterStatus === 'archived' ? 'Archived' : 'Approved'})</span>
          </a>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
            Error loading requests: {error.message}
          </div>
        )}
        {/* Excel-Style Crisp Grid Table */}
        <div
          data-animate
          data-animate-delay="2"
          className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm"
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-[#093C5D] text-[11px] font-semibold uppercase tracking-wider text-white">
                <th className="w-10 border-r border-white/15 px-2.5 py-2.5 text-center">#</th>
                <th className="border-r border-white/15 px-3 py-2.5">Date</th>
                <th className="border-r border-white/15 px-3 py-2.5">Donor Name</th>
                <th className="border-r border-white/15 px-3 py-2.5">CID / Phone</th>
                <th className="border-r border-white/15 px-3 py-2.5">BoB Acc.</th>
                <th className="border-r border-white/15 px-3 py-2.5 text-right">Monthly</th>
                <th className="border-r border-white/15 px-3 py-2.5 text-right">1-Yr Total</th>
                <th className="border-r border-white/15 px-3 py-2.5">Email</th>
                <th className="border-r border-white/15 px-3 py-2.5">Status / Ref</th>
                <th className="px-3 py-2.5">Verify &amp; Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {!requests || requests.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-sm text-slate-500">
                    No {filterStatus !== 'all' ? filterStatus : ''} certificate requests found.
                  </td>
                </tr>
              ) : (
                requests.map((req, index) => {
                  const monthly = Number(req.monthly_amount) || 0;
                  return (
                    <tr
                      key={req.id}
                      className="even:bg-slate-50/75 hover:bg-sky-50/60"
                    >
                      <td className="border-r border-slate-200 bg-slate-50 px-2.5 py-2 text-center font-mono text-[11px] text-slate-400">
                        {index + 1}
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 text-slate-600">
                        {new Date(req.created_at).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: '2-digit',
                        })}
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 font-semibold text-slate-900">
                        {req.salutation} {req.full_name}
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 font-mono">
                        <div className="font-medium text-slate-800">{req.cid_number}</div>
                        <div className="text-[11px] text-slate-500">
                          {req.phone_number || 'No phone'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 font-mono">
                        {req.bob_account_number ? (
                          <span className="font-semibold text-[#093C5D]">
                            {req.bob_account_number}
                          </span>
                        ) : (
                          <span className="font-sans text-[11px] italic text-slate-400">
                            Optional
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 text-right font-mono font-medium text-slate-900">
                        Nu. {monthly.toLocaleString('en-US')}
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2 text-right font-mono font-semibold text-[#093C5D]">
                        Nu. {(monthly * 12).toLocaleString('en-US')}
                      </td>
                      <td className="max-w-[180px] truncate border-r border-slate-200 px-3 py-2 text-slate-600" title={req.email}>
                        {req.email}
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2">
                        {req.status === 'approved' ? (
                          <div>
                            <span className="inline-flex rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Approved
                            </span>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                              {req.ref_number}
                            </div>
                          </div>
                        ) : req.status === 'rejected' ? (
                          <span className="inline-flex rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                            Rejected
                          </span>
                        ) : req.status === 'archived' ? (
                          <div>
                            <span className="inline-flex rounded bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              Archived
                            </span>
                            {req.ref_number && (
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                {req.ref_number}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <CertificateActionButtons
                          id={req.id}
                          status={req.status}
                          monthlyAmount={req.monthly_amount}
                          pdfStoragePath={req.pdf_storage_path}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Official Clean Footer */}
      <footer className="relative z-10 mt-10 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-600 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/lhaksam-logo.png"
              alt="Lhak-Sam"
              className="h-6 w-6 rounded-full object-contain"
            />
            <span>
              <strong className="text-[#093C5D]">Lhak-Sam (BNP+)</strong> • CSOA Reg. No.: CSOA/PBO-10 • Tax Exempt No.: LAX-00012
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>Tel: 02-3337687</span>
            <a
              href="http://lhaksam.org.bt"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#093C5D] hover:underline"
            >
              lhaksam.org.bt
            </a>
            <a
              href="mailto:lhaksamfund@gmail.com"
              className="font-medium text-[#093C5D] hover:underline"
            >
              lhaksamfund@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
