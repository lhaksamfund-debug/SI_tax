'use server';

import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import nodemailer from 'nodemailer';
import { renderToBuffer } from '@react-pdf/renderer';
import React from 'react';
import { TaxCertificatePDF } from '@/components/pdf/TaxCertificatePDF';

// Configure Gmail SMTP transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

// Admin client with Service Role key to bypass RLS for storage uploads & signed URLs
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Helper: Verify that the current request comes from an authenticated staff user
async function verifyStaffUser() {
  const cookieStore = await cookies();
  const supabaseUserClient = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabaseUserClient.auth.getUser();

  if (error || !user) {
    return null;
  }
  return user;
}

/**
 * 1. Approve a pending request, generate the signed & sealed PDF,
 *    upload it to Supabase Storage, and email the donor via Gmail.
 */
export async function approveTaxCertificate(
  certificateId: string,
  verifiedMonthlyAmount?: number
) {
  try {
    // 1. Verify staff login
    const user = await verifyStaffUser();
    if (!user) {
      return { success: false, error: 'Unauthorized: Staff login required.' };
    }

    const updatePayload: Record<string, any> = {
      status: 'approved',
      approved_by: user.id,
    };

    if (verifiedMonthlyAmount !== undefined) {
      if (isNaN(verifiedMonthlyAmount) || verifiedMonthlyAmount < 50 || verifiedMonthlyAmount > 100000) {
        return { success: false, error: 'Please enter a valid verified monthly amount.' };
      }
      updatePayload.monthly_amount = verifiedMonthlyAmount;
    }

    // 2. Update status (and verified amount if edited) -> trigger assigns ref_number & issued_date
    const { data: cert, error: updateError } = await supabaseAdmin
      .from('tax_certificates')
      .update(updatePayload)
      .eq('id', certificateId)
      .eq('status', 'pending')
      .select()
      .single();

    if (updateError || !cert) {
      return {
        success: false,
        error: updateError?.message || 'Certificate already approved or not found.',
      };
    }

    // 3. Render the PDF buffer on the server
    const pdfBuffer = await renderToBuffer(
      React.createElement(TaxCertificatePDF, { data: cert }) as any
    );


    // 4. Upload PDF to private Supabase Storage bucket
    const safeRef = cert.ref_number.replace(/\//g, '-'); // e.g., Lhak-Sam-01-4956
    const storagePath = `2026/${safeRef}_${cert.cid_number}.pdf`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from('tax-certificates')
      .upload(storagePath, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    // Save storage path back to the database record
    await supabaseAdmin
      .from('tax_certificates')
      .update({ pdf_storage_path: storagePath })
      .eq('id', cert.id);

    // 5. Generate a 7-day secure download link (604800 seconds)
    const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
      .from('tax-certificates')
      .createSignedUrl(storagePath, 60 * 60 * 24 * 7);

    if (signedUrlError || !signedUrlData?.signedUrl) {
      throw new Error('Failed to generate secure download link.');
    }

    // 6. Send email via Gmail SMTP with both the download link and PDF attachment
    await transporter.sendMail({
      from: `"Lhak-Sam Secretariat" <${process.env.GMAIL_USER}>`,
      to: cert.email,
      subject: `Tax Exemption Certificate (${cert.ref_number}) - Lhak-Sam`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222; max-width: 600px;">
          <p>Kuzuzangpo la <strong>${cert.salutation} ${cert.full_name}</strong>,</p>
          <p>Thank you for your generous monthly contribution of <strong>Nu. ${Number(cert.monthly_amount).toLocaleString('en-US')}</strong> towards Lhak-Sam (BNP+) for the period <strong>${cert.period_text}</strong>.</p>
          <p>Your standing instruction contribution has been verified. Your official Tax Exemption Certificate (Ref: <strong>${cert.ref_number}</strong>) is attached to this email, or you can download it using the secure link below:</p>
          <p style="margin: 24px 0;">
            <a href="${signedUrlData.signedUrl}" 
               style="background-color: #1d4ed8; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Download Tax Exemption Certificate (PDF)
            </a>
          </p>
          <p style="font-size: 13px; color: #666;">Note: This download link remains valid for 7 days. Please keep the attached PDF copy for your tax filing records.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #555;">
            <strong>Lhak-Sam (Altruism)</strong><br />
            Bhutan Network of People Living with HIV/AIDS (BNP+)<br />
            CSOA Registration No.: CSOA/PBO-10 | Tax Exempt Number: LAX-00012
          </p>
        </div>
      `,
      attachments: [
        {
          filename: `${safeRef}_Tax_Exemption_Certificate.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    // 7. Refresh the admin dashboard UI
    revalidatePath('/admin/tax-certificates');
    return { success: true, refNumber: cert.ref_number };
  } catch (err: any) {
    console.error('Approval Error:', err);
    return {
      success: false,
      error: err.message || 'An unexpected error occurred while issuing the certificate.',
    };
  }
}

/**
 * 2. Reject a pending request without consuming a reference number.
 */
export async function rejectTaxCertificate(certificateId: string) {
  try {
    const user = await verifyStaffUser();
    if (!user) {
      return { success: false, error: 'Unauthorized: Staff login required.' };
    }

    const { error } = await supabaseAdmin
      .from('tax_certificates')
      .update({ status: 'rejected' })
      .eq('id', certificateId)
      .eq('status', 'pending');

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath('/admin/tax-certificates');
    return { success: true };
  } catch (err: any) {
    console.error('Rejection Error:', err);
    return {
      success: false,
      error: err.message || 'Failed to reject request.',
    };
  }
}

/**
 * 3. Generate a temporary 10-minute signed URL so staff can view/download
 *    an already issued PDF from the admin table.
 */
export async function getCertificateDownloadUrl(storagePath: string) {
  try {
    const user = await verifyStaffUser();
    if (!user) {
      return { success: false, error: 'Unauthorized: Staff login required.' };
    }

    const { data, error } = await supabaseAdmin.storage
      .from('tax-certificates')
      .createSignedUrl(storagePath, 60 * 10); // Valid for 10 minutes

    if (error || !data?.signedUrl) {
      return { success: false, error: 'Could not retrieve PDF.' };
    }

    return { success: true, url: data.signedUrl };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Failed to generate download link.',
    };
  }
}
/**
 * 4. Move approved/rejected certificates to the Archive (Recycle Bin)
 *    to keep the active dashboard fast and uncluttered.
 */
export async function archiveTaxCertificate(certificateId: string) {
  try {
    const user = await verifyStaffUser();
    if (!user) {
      return { success: false, error: 'Unauthorized: Staff login required.' };
    }

    const { error } = await supabaseAdmin
      .from('tax_certificates')
      .update({ status: 'archived' })
      .eq('id', certificateId);

    if (error) throw new Error(error.message);

    revalidatePath('/admin/tax-certificates');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to archive record.' };
  }
}

/**
 * 5. Restore an archived record back to 'approved'
 */
export async function restoreTaxCertificate(certificateId: string) {
  try {
    const user = await verifyStaffUser();
    if (!user) {
      return { success: false, error: 'Unauthorized: Staff login required.' };
    }

    const { error } = await supabaseAdmin
      .from('tax_certificates')
      .update({ status: 'approved' })
      .eq('id', certificateId);

    if (error) throw new Error(error.message);

    revalidatePath('/admin/tax-certificates');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to restore record.' };
  }
}
