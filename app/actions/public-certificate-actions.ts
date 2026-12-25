'use server';

import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CURRENT_PERIOD = 'January 2026 to December 2026';

export interface SubmitRequestInput {
  salutation: 'Mr.' | 'Ms.' | 'Mrs.';
  fullName: string;
  cidNumber: string;
  phoneNumber: string;
  bobAccount?: string | null;
  email: string;
  monthlyAmount: number;
}

export async function submitDonorCertificateRequest(input: SubmitRequestInput) {
  try {
    const cleanName = input.fullName.trim().replace(/\s+/g, ' ');

    const cleanCid = input.cidNumber.trim();
    const cleanPhone = input.phoneNumber.trim();
    const cleanBob = input.bobAccount ? input.bobAccount.trim() : null;
    const cleanEmail = input.email.trim().toLowerCase();
    const amountNum = Number(input.monthlyAmount);

    // 1. Server-side validation checks
    if (!/^[A-Za-z\s]{2,}$/.test(cleanName)) {
      return { success: false, error: 'Please enter a valid full name (letters and spaces only).' };
    }
    if (!/^[1-9]\d{10}$/.test(cleanCid)) {
      return { success: false, error: 'Please enter a valid 11-digit CID number.' };
    }
    if (!/^(17|77)\d{6}$/.test(cleanPhone)) {
      return { success: false, error: 'Please enter a valid 8-digit Bhutanese mobile number (starting with 17 or 77).' };
    }

    if (cleanBob && !/^[1-9]\d{8}$/.test(cleanBob)) {
      return { success: false, error: 'If provided, BoB account number must be 9 digits and not start with 0.' };
    }
    if (!Number.isInteger(amountNum) || amountNum < 50 || amountNum > 1000) {
      return { success: false, error: 'Monthly amount must be between Nu. 50 and Nu. 1,000.' };
    }

    // 2. Duplicate Submission Guard for the same CID & Period
    const { data: existing, error: lookupError } = await supabaseAdmin
      .from('tax_certificates')
      .select('id, status, ref_number, created_at')
      .eq('cid_number', cleanCid)
      .eq('period_text', CURRENT_PERIOD)
      .in('status', ['pending', 'approved', 'archived'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lookupError) {
      return { success: false, error: 'Unable to verify existing records. Please try again.' };
    }

    if (existing) {
      if (existing.status === 'pending') {
        return {
          success: false,
          isDuplicate: true,
          error: `A certificate request for CID ${cleanCid} (${CURRENT_PERIOD}) is already pending verification. Use "Check Request Status" to track it.`,
        };
      }
      return {
        success: false,
        isDuplicate: true,
        error: `A Tax Exemption Certificate (Ref: ${existing.ref_number || 'Issued'}) has already been issued for CID ${cleanCid} for ${CURRENT_PERIOD}.`,
      };
    }

    // 3. Insert new request
    const { error: insertError } = await supabaseAdmin
      .from('tax_certificates')
      .insert({
        salutation: input.salutation,
        full_name: cleanName,
        cid_number: cleanCid,
        phone_number: cleanPhone,
        bob_account_number: cleanBob || null,
        email: cleanEmail,
        monthly_amount: amountNum,
        period_text: CURRENT_PERIOD,
      });

    if (insertError) {
      return { success: false, error: insertError.message || 'Could not submit request.' };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'An unexpected error occurred.',
    };
  }
}

export async function checkCertificateStatusByCid(cidNumber: string) {
  try {
    const cleanCid = cidNumber.trim();
    if (!/^[1-9]\d{10}$/.test(cleanCid)) {
      return { success: false, error: 'Please enter a valid 11-digit CID number.' };
    }

    const { data, error } = await supabaseAdmin
      .from('tax_certificates')
      .select('salutation, full_name, status, ref_number, issued_date, created_at, period_text')
      .eq('cid_number', cleanCid)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return { success: false, error: 'Error checking status. Please try again later.' };
    }

    if (!data) {
      return {
        success: false,
        notFound: true,
        error: 'No certificate request found for this CID number.',
      };
    }

    return {
      success: true,
      record: {
        donorName: `${data.salutation} ${data.full_name}`,
        status: data.status as 'pending' | 'approved' | 'rejected' | 'archived',
        refNumber: data.ref_number || null,
        issuedDate: data.issued_date || null,
        submittedDate: data.created_at,
        periodText: data.period_text || CURRENT_PERIOD,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Unable to check status right now.',
    };
  }
}
