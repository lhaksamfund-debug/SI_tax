'use client';

import { HowItWorksCards } from '@/components/public/HowItWorksCards';
import { useState } from 'react';
import Link from 'next/link';
import { HeroKenBurns } from '@/components/public/HeroKenBurns';
import {
  submitDonorCertificateRequest,
  checkCertificateStatusByCid,
} from '@/app/actions/public-certificate-actions';

const LHAKSAM_WEBSITE_URL = 'http://lhaksam.org.bt';
const NATIONAL_HIV_UPDATE_URL = 'https://hiv-analytics.vercel.app/';

export default function DonorCertificateRequestPage() {
  const [salutation, setSalutation] = useState<'Mr.' | 'Ms.' | 'Mrs.'>('Mr.');
  const [fullName, setFullName] = useState('');
  const [cidNumber, setCidNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bobAccount, setBobAccount] = useState('');
  const [email, setEmail] = useState('');
  const [monthlyAmount, setMonthlyAmount] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDuplicateError, setIsDuplicateError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    cidNumber?: string;
    phoneNumber?: string;
    bobAccount?: string;
    monthlyAmount?: string;
    email?: string;
  }>({});
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [lookupCid, setLookupCid] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<{
    donorName: string;
    status: 'pending' | 'approved' | 'rejected' | 'archived';
    refNumber: string | null;
    issuedDate: string | null;
    submittedDate: string;
    periodText: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsDuplicateError(false);

    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    const cleanCid = cidNumber.trim();
    const cleanPhone = phoneNumber.trim();
    const cleanBob = bobAccount.trim();
    const cleanAmount = monthlyAmount.trim();
    const amountNum = Number(cleanAmount);
    const cleanEmail = email.trim().toLowerCase();

    const newErrors: typeof fieldErrors = {};

    if (!/^[A-Za-z\s]{2,}$/.test(cleanName)) {
      newErrors.fullName = 'please enter correct name';
    }

    if (!/^[1-9]\d{10}$/.test(cleanCid)) {
      newErrors.cidNumber = 'please enter correct CID number';
    }

    if (!/^(17|77)\d{6}$/.test(cleanPhone)) {
      newErrors.phoneNumber = 'please enter valid 8-digit mobile number (17/77)';
    }


    if (cleanBob) {
      if (cleanBob.startsWith('0')) {
        newErrors.bobAccount = 'Account no doesnt start with zero';
      } else if (!/^[1-9]\d{8}$/.test(cleanBob)) {
        newErrors.bobAccount = 'Please enter a valid 9-digit Bank of Bhutan (BoB) account number';
      }
    }

    if (!/^\d+$/.test(cleanAmount) || amountNum < 50 || amountNum > 1000) {
      newErrors.monthlyAmount = 'please enter correct amount';
    }

    const emailRegex =
      /^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
    if (!emailRegex.test(cleanEmail) || cleanEmail.includes('..')) {
      newErrors.email = 'please enter correct email';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    const res = await submitDonorCertificateRequest({
      salutation,
      fullName: cleanName,
      cidNumber: cleanCid,
      phoneNumber: cleanPhone,
      bobAccount: cleanBob || null,
      email: cleanEmail,
      monthlyAmount: amountNum,
    });

    setLoading(false);

    if (!res.success) {
      setError(res.error || 'Could not submit your request. Please try again.');
      setIsDuplicateError(Boolean(res.isDuplicate));
      return;
    }

    setSubmitted(true);
  };

  const handleStatusLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);

    if (!/^[1-9]\d{10}$/.test(lookupCid.trim())) {
      setLookupError('Please enter a valid 11-digit CID number.');
      return;
    }

    setLookupLoading(true);
    const res = await checkCertificateStatusByCid(lookupCid);
    setLookupLoading(false);

    if (!res.success || !res.record) {
      setLookupError(res.error || 'No request found for this CID.');
      return;
    }

    setLookupResult(res.record);
  };
  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-[#DDE8F0] via-[#F6F8FA] to-[#EAE4D9] text-slate-900">
      {/* Subtle Fixed Dragon Watermark Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-center bg-no-repeat opacity-[0.07]"
        style={{
          backgroundImage: "url('/images/dragon_background.png')",
          backgroundSize: 'min(820px, 90vw)',
        }}
      />

      {/* Top Official Header (Fluid Mobile-First) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <a
            href={LHAKSAM_WEBSITE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3"
          >
            <img
              src="/images/lhaksam-logo.png"
              alt="Lhak-Sam Logo"
              className="h-10 w-10 shrink-0 rounded-full border border-[#093C5D]/20 object-contain p-0.5 sm:h-11 sm:w-11"
            />
            <div className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight text-[#093C5D]">
                Lhak-Sam (BNP+)
              </span>
              <span className="block truncate text-[11px] text-slate-600">
                Bhutan Network of People Living with HIV/AIDS
              </span>
            </div>
          </a>

          <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto md:items-center md:gap-2.5">
            {/* 1. National HIV Update Pill (Full-width centered banner pill on mobile) */}
            {/* 1. National HIV Update Pill (Prominent Crimson-Red Badge) */}
            <a
              href={NATIONAL_HIV_UPDATE_URL}
              target="_blank"
              rel="noreferrer"
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white shadow-sm ring-2 ring-red-700/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-800 hover:shadow-md md:col-span-1 md:py-1.5"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
              </span>
              <span>National HIV Update (Latest)</span>
            </a>


            {/* 2. Check Request Status Pill (Equal 50% width on mobile) */}
            <button
              type="button"
              onClick={() => {
                setLookupCid(cidNumber);
                setLookupError(null);
                setLookupResult(null);
                setStatusModalOpen(true);
              }}
              className="inline-flex items-center justify-center rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-center text-xs font-semibold text-emerald-950 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-100 hover:shadow-sm sm:px-4 sm:py-1.5"
            >
              Check Status
            </button>

            {/* 3. Lhak-Sam Website Pill (Equal 50% width on mobile) */}
            <a
              href={LHAKSAM_WEBSITE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-[#093C5D] px-3 py-2 text-center text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0E527E] hover:shadow-sm sm:px-4 sm:py-1.5"
            >
              Lhak-Sam Website
            </a>
          </div>

        </div>
      </header>

      {/* Full-Width Hero Ken Burns Banner */}
      <div className="relative z-10 w-full">
        <HeroKenBurns />
      </div>

      {/* Main Content (Wider max-w-7xl + Sidebar on Left) */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* LEFT SIDEBAR: Status Check & How It Works (#F1F3F7 Containers) */}
          <aside className="order-2 space-y-5 lg:order-1 lg:col-span-4">
            <div
              data-animate
              className="card-hover rounded-2xl border border-slate-200/90 bg-[#F1F3F7] p-6 shadow-sm"
            >
              <span className="inline-block rounded-full bg-[#093C5D] px-3 py-0.5 text-[11px] font-semibold text-white">
                Instant Tracking
              </span>
              <h3 className="mt-2.5 text-base font-bold text-[#093C5D]">
                Already Submitted a Request?
              </h3>
              <div className="mt-1 text-xs leading-relaxed text-slate-600">
                Enter your 11-digit CID number to check if your certificate is pending verification or already issued.
              </div>
              <button
                type="button"
                onClick={() => {
                  setLookupCid(cidNumber);
                  setLookupError(null);
                  setLookupResult(null);
                  setStatusModalOpen(true);
                }}
                className="mt-4 w-full rounded-xl bg-[#093C5D] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E527E]"
              >
                Check Request Status by CID
              </button>
            </div>

            <HowItWorksCards />

          </aside>
          {/* RIGHT COLUMN: Request Form (#F1F3F7 Container) */}
          <div className="order-1 lg:order-2 lg:col-span-8">
            <div
              data-animate
              data-animate-delay="1"
              className="rounded-2xl border border-slate-200/90 bg-[#F1F3F7] p-6 shadow-sm sm:p-8"
            >
              {submitted ? (
                <div className="py-4 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#093C5D] text-2xl font-bold text-white">
                    ✓
                  </div>
                  <h2 className="text-xl font-bold text-[#093C5D]">
                    Certificate Request Received
                  </h2>
                  <div className="mt-2 text-sm leading-relaxed text-slate-700">
                    Kuzuzangpo la{' '}
                    <strong>
                      {salutation} {fullName}
                    </strong>
                    . Your request for the{' '}
                    <strong>January 2026 – December 2026</strong> Tax Exemption Certificate has been submitted.
                  </div>
                  <div className="mt-3 text-sm leading-relaxed text-slate-700">
                    Once our secretariat verifies your Bank of Bhutan standing instruction record, your signed and sealed PDF certificate will be emailed to{' '}
                    <span className="font-semibold text-[#093C5D]">{email}</span>.
                  </div>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setLookupCid(cidNumber);
                        setStatusModalOpen(true);
                      }}
                      className="rounded-xl bg-[#093C5D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E527E]"
                    >
                      Track Request Status
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setFullName('');
                        setCidNumber('');
                        setPhoneNumber('');
                        setBobAccount('');
                        setEmail('');
                        setMonthlyAmount('');
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Submit Another Request
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="border-b border-slate-200/90 pb-4">
                    <span className="inline-block rounded-full bg-[#093C5D] px-3 py-0.5 text-[11px] font-semibold text-white">
                      2026 Tax Exemption Form
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-[#093C5D] sm:text-xl">
                      Request Tax Exemption Certificate
                    </h2>
                    <div className="mt-1 text-xs text-slate-600 sm:text-sm">
                      For monthly donors via Bank of Bhutan (BoB) standing instruction (Jan – Dec 2026).
                    </div>
                  </div>
                  <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#093C5D]">
                          Title
                        </label>
                        <select
                          value={salutation}
                          onChange={(e) =>
                            setSalutation(e.target.value as 'Mr.' | 'Ms.' | 'Mrs.')
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm focus:border-[#093C5D] focus:outline-none"
                        >
                          <option value="Mr.">Mr.</option>
                          <option value="Ms.">Ms.</option>
                          <option value="Mrs.">Mrs.</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-sm font-semibold text-[#093C5D]">
                          Full Name (as per CID)
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (/[^A-Za-z\s]/.test(val)) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                fullName: 'please enter correct name',
                              }));
                              setFullName(val.replace(/[^A-Za-z\s]/g, ''));
                            } else {
                              setFullName(val);
                              setFieldErrors((prev) => ({
                                ...prev,
                                fullName: undefined,
                              }));
                            }
                          }}
                          placeholder="e.g. Sonam Tshering"
                          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base sm:text-sm focus:outline-none ${
                            fieldErrors.fullName
                              ? 'border-red-500 focus:border-red-600'
                              : 'border-slate-300 focus:border-[#093C5D]'
                          }`}
                        />
                        <div
                          className={`overflow-hidden text-xs font-medium text-red-600 transition-all duration-300 ease-in-out ${
                            fieldErrors.fullName
                              ? 'mt-1 max-h-10 opacity-100'
                              : 'max-h-0 opacity-0'
                          }`}
                        >
                          {fieldErrors.fullName}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#093C5D]">
                        Citizenship Identity Card (CID) No.
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={11}
                        required
                        value={cidNumber}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          if (digitsOnly.startsWith('0')) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              cidNumber: 'please enter correct CID number',
                            }));
                            setCidNumber(digitsOnly.replace(/^0+/, ''));
                          } else {
                            setCidNumber(digitsOnly);
                            setFieldErrors((prev) => ({
                              ...prev,
                              cidNumber: undefined,
                            }));
                          }
                        }}
                        placeholder="11-digit CID number"
                        className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm focus:outline-none ${
                          fieldErrors.cidNumber
                            ? 'border-red-500 focus:border-red-600'
                            : 'border-slate-300 focus:border-[#093C5D]'
                        }`}
                      />
                      <div
                        className={`overflow-hidden text-xs font-medium text-red-600 transition-all duration-300 ease-in-out ${
                          fieldErrors.cidNumber
                            ? 'mt-1 max-h-10 opacity-100'
                            : 'max-h-0 opacity-0'
                        }`}
                      >
                        {fieldErrors.cidNumber}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#093C5D]">
                        Mobile Phone Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        required
                        value={phoneNumber}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          setPhoneNumber(digitsOnly);
                          if (
                            digitsOnly.length > 0 &&
                            !/^(1|7|17\d*|77\d*)$/.test(digitsOnly)
                          ) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              phoneNumber: 'please enter valid 8-digit mobile number (17/77)',
                            }));
                          } else {
                            setFieldErrors((prev) => ({
                              ...prev,
                              phoneNumber: undefined,
                            }));
                          }
                        }}
                        placeholder="e.g. 17123456 or 77123456"
                        className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm focus:outline-none ${
                          fieldErrors.phoneNumber
                            ? 'border-red-500 focus:border-red-600'
                            : 'border-slate-300 focus:border-[#093C5D]'
                        }`}
                      />
                      <div
                        className={`overflow-hidden text-xs font-medium text-red-600 transition-all duration-300 ease-in-out ${
                          fieldErrors.phoneNumber
                            ? 'mt-1 max-h-10 opacity-100'
                            : 'max-h-0 opacity-0'
                        }`}
                      >
                        {fieldErrors.phoneNumber}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#093C5D]">
                        Bank of Bhutan (BoB) Account Number{' '}

                        <span className="font-normal text-slate-500">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={9}
                        value={bobAccount}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/\D/g, '');
                          if (digitsOnly.startsWith('0')) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              bobAccount: 'Account no doesnt start with zero',
                            }));
                            setBobAccount(digitsOnly.replace(/^0+/, ''));
                          } else {
                            setBobAccount(digitsOnly);
                            setFieldErrors((prev) => ({
                              ...prev,
                              bobAccount: undefined,
                            }));
                          }
                        }}
                        placeholder="9-digit BoB account number (if available)"
                        className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm focus:outline-none ${
                          fieldErrors.bobAccount
                            ? 'border-red-500 focus:border-red-600'
                            : 'border-slate-300 focus:border-[#093C5D]'
                        }`}
                      />
                      <div
                        className={`overflow-hidden text-xs font-medium text-red-600 transition-all duration-300 ease-in-out ${
                          fieldErrors.bobAccount
                            ? 'mt-1 max-h-10 opacity-100'
                            : 'max-h-0 opacity-0'
                        }`}
                      >
                        {fieldErrors.bobAccount}
                      </div>
                      <span className="mt-1 block text-xs text-slate-500">
                        Used for secretariat verification only and will not appear on your certificate.
                      </span>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#093C5D]">
                        Monthly Amount Contributed (Nu. 50 – 1,000)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={monthlyAmount}
                        onChange={(e) => {
                          const rawVal = e.target.value;
                          if (/\D/.test(rawVal)) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              monthlyAmount: 'please enter correct amount',
                            }));
                            setMonthlyAmount(rawVal.replace(/\D/g, ''));
                            return;
                          }
                          setMonthlyAmount(rawVal);
                          if (rawVal === '') {
                            setFieldErrors((prev) => ({
                              ...prev,
                              monthlyAmount: undefined,
                            }));
                            return;
                          }
                          const num = Number(rawVal);
                          if (rawVal.startsWith('0') || num < 50 || num > 1000) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              monthlyAmount: 'please enter correct amount',
                            }));
                          } else {
                            setFieldErrors((prev) => ({
                              ...prev,
                              monthlyAmount: undefined,
                            }));
                          }
                        }}
                        placeholder="e.g. 100 (Min: 50, Max: 1000)"
                        className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base sm:text-sm focus:outline-none ${
                          fieldErrors.monthlyAmount
                            ? 'border-red-500 focus:border-red-600'
                            : 'border-slate-300 focus:border-[#093C5D]'
                        }`}
                      />
                      <div
                        className={`overflow-hidden text-xs font-medium text-red-600 transition-all duration-300 ease-in-out ${
                          fieldErrors.monthlyAmount
                            ? 'mt-1 max-h-10 opacity-100'
                            : 'max-h-0 opacity-0'
                        }`}
                      >
                        {fieldErrors.monthlyAmount}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#093C5D]">
                        Email Address (to receive PDF certificate)
                      </label>
                      <input
                        type="text"
                        inputMode="email"
                        required
                        value={email}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (/\s/.test(val)) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              email: 'please enter correct email',
                            }));
                            setEmail(val.replace(/\s/g, ''));
                          } else {
                            setEmail(val);
                            setFieldErrors((prev) => ({
                              ...prev,
                              email: undefined,
                            }));
                          }
                        }}
                        placeholder="you@example.com"
                        className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base sm:text-sm focus:outline-none ${
                          fieldErrors.email
                            ? 'border-red-500 focus:border-red-600'
                            : 'border-slate-300 focus:border-[#093C5D]'
                        }`}
                      />
                      <div
                        className={`overflow-hidden text-xs font-medium text-red-600 transition-all duration-300 ease-in-out ${
                          fieldErrors.email
                            ? 'mt-1 max-h-10 opacity-100'
                            : 'max-h-0 opacity-0'
                        }`}
                      >
                        {fieldErrors.email}
                      </div>
                    </div>
                    {error && (
                      <div
                        className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                          isDuplicateError
                            ? 'border-amber-300 bg-amber-50 text-amber-950'
                            : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        <div>{error}</div>
                        {isDuplicateError && (
                          <button
                            type="button"
                            onClick={() => {
                              setLookupCid(cidNumber);
                              setStatusModalOpen(true);
                            }}
                            className="mt-2 inline-block font-semibold text-[#093C5D] underline"
                          >
                            Check your request status now →
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-xl bg-[#093C5D] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E527E] disabled:opacity-50"
                    >
                      {loading ? 'Submitting Request...' : 'Submit Certificate Request'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
      {/* Self-Service Check Request Status Modal */}
      {statusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-[#F1F3F7] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-[#093C5D]">
                Check Certificate Request Status
              </h3>
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-[#093C5D]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleStatusLookup} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#093C5D]">
                  Enter Your 11-Digit CID Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  required
                  value={lookupCid}
                  onChange={(e) => {
                    setLookupCid(e.target.value.replace(/\D/g, '').replace(/^0+/, ''));
                    setLookupError(null);
                  }}
                  placeholder="e.g. 11513005442"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm focus:border-[#093C5D] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="w-full rounded-xl bg-[#093C5D] py-2.5 text-sm font-semibold text-white hover:bg-[#0E527E] disabled:opacity-50"
              >
                {lookupLoading ? 'Checking...' : 'Check Status'}
              </button>
            </form>
            {lookupError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {lookupError}
              </div>
            )}
            {lookupResult && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#093C5D]">
                    {lookupResult.donorName}
                  </span>
                  {lookupResult.status === 'approved' ||
                  lookupResult.status === 'archived' ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                      Approved &amp; Issued
                    </span>
                  ) : lookupResult.status === 'rejected' ? (
                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-800">
                      Rejected
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                      Pending Verification
                    </span>
                  )}
                </div>
                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 text-slate-600">
                  <div>
                    <strong>Period:</strong> {lookupResult.periodText}
                  </div>
                  {lookupResult.refNumber && (
                    <div>
                      <strong>Reference No.:</strong>{' '}
                      <span className="font-mono font-semibold text-[#093C5D]">
                        {lookupResult.refNumber}
                      </span>
                    </div>
                  )}
                  {lookupResult.issuedDate && (
                    <div>
                      <strong>Issued Date:</strong> {lookupResult.issuedDate}
                    </div>
                  )}
                  {lookupResult.status === 'pending' && (
                    <div className="pt-1 text-slate-500">
                      Your request is in the queue for secretariat verification. Once approved, the PDF will be sent to your email.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Official Clean Footer (max-w-7xl) */}
      <footer className="relative z-10 mt-12 border-t border-slate-200/90 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:px-6 lg:px-8">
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
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href={LHAKSAM_WEBSITE_URL}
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
            <Link
              href="/login"
              className="text-slate-500 hover:text-[#093C5D]"
            >
              Staff Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
