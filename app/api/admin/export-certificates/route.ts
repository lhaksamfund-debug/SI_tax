import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import JSZip from 'jszip';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const supabaseUser = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } }
  );

  const { data: { user } } = await supabaseUser.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get('status') || 'approved';

  let query = supabaseAdmin
    .from('tax_certificates')
    .select('*')
    .order('ref_number', { ascending: true });

  if (statusFilter === 'all') {
    query = query.in('status', ['approved', 'archived']);
  } else {
    query = query.eq('status', statusFilter);
  }

  const { data: records, error } = await query;
  if (error || !records) {
    return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 });
  }

  const zip = new JSZip();
  const csvRows = [
    ['Ref Number', 'Issued Date', 'Salutation', 'Full Name', 'CID', 'Phone', 'BoB Account', 'Monthly (Nu.)', 'Annual Total (Nu.)', 'Email', 'Status'].join(','),
  ];

  for (const rec of records) {
    csvRows.push(
      [
        rec.ref_number || '',
        rec.issued_date || '',
        rec.salutation,
        `"${rec.full_name.replace(/"/g, '""')}"`,
        rec.cid_number,
        rec.phone_number || '',
        rec.bob_account_number || '',
        rec.monthly_amount,
        Number(rec.monthly_amount) * 12,
        rec.email,
        rec.status,
      ].join(',')
    );

    if (rec.pdf_storage_path) {
      const { data: fileBlob } = await supabaseAdmin.storage
        .from('tax-certificates')
        .download(rec.pdf_storage_path);

      if (fileBlob) {
        const arrayBuffer = await fileBlob.arrayBuffer();
        const filename = rec.pdf_storage_path.split('/').pop() || `${rec.cid_number}.pdf`;
        zip.file(`pdfs/${filename}`, arrayBuffer);
      }
    }
  }

  zip.file('certificates_summary.csv', csvRows.join('\n'));
  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

  return new NextResponse(new Uint8Array(zipBuffer), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="Lhak-Sam_Tax_Certificates_${statusFilter}_2026.zip"`,
    },
  });
}
