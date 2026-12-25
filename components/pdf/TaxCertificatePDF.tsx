import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  Image,
  Link,
  Font,
  StyleSheet,
} from '@react-pdf/renderer';
import fs from 'fs';
import path from 'path';
import { toWords } from 'number-to-words';

// Prevent mid-word hyphenation like "Ngul-trum"
Font.registerHyphenationCallback((word) => [word]);

export interface TaxCertificateData {
  id: string;
  salutation: 'Mr.' | 'Ms.' | 'Mrs.';
  full_name: string;
  cid_number: string;
  bob_account_number?: string | null;
  email: string;
  monthly_amount: number | string;
  period_text: string;
  ref_number: string;
  issued_date: string;
}

// Load PNG images as Base64 Data URIs so @react-pdf/renderer renders them reliably on Windows & Vercel
function loadImageAsDataUri(filename: string): string | null {
  try {
    const filePath = path.join(process.cwd(), 'assets', 'certificate', filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`[TaxCertificatePDF] Missing image file: ${filePath}`);
      return null;
    }
    const buffer = fs.readFileSync(filePath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  } catch (err) {
    console.error(`[TaxCertificatePDF] Error reading ${filename}:`, err);
    return null;
  }
}

// Helper: Format YYYY-MM-DD into "December 25, 2026"
function formatOfficialDate(dateStr: string): string {
  const date = dateStr ? new Date(dateStr) : new Date();
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// Helper: Convert numeric amount to Title Case Ngultrum words (e.g., 100 -> "Ngultrum One Hundred only")
function formatNgultrumInWords(amount: number | string): string {
  const num = Math.floor(Number(amount));
  if (isNaN(num) || num <= 0) return '';
  const words = toWords(num)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
  return `Ngultrum ${words} only`;
}

// Helper: Extract first name for closing paragraph
function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Times-Roman',
    fontSize: 12,
    lineHeight: 1.55,
    color: '#111111',
    paddingTop: 12,
    paddingBottom: 48,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  contentArea: {
    flexGrow: 1,
  },
  bodyWrapper: {
    paddingHorizontal: 54,
  },
  headerImage: {
    width: '99.5%',
    height: 'auto',
    alignSelf: 'center',
    marginBottom: 18,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    fontSize: 11.5,
  },
  bold: {
    fontFamily: 'Times-Bold',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 22,
  },
  title: {
    fontFamily: 'Times-Bold',
    fontSize: 14,
    textDecoration: 'underline',
  },
  paragraph: {
    marginBottom: 14,
    textAlign: 'justify',
  },
  signatureSection: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    gap: 36,
  },
  signatoryBlock: {
    width: 210,
  },
  signatureImage: {
    width: 140,
    height: 55,
    objectFit: 'contain',
    marginBottom: 4,
  },
  sealImage: {
    width: 98,
    height: 98,
    objectFit: 'contain',
  },
  footerContainer: {
    marginHorizontal: 54,
    borderTopWidth: 0.5,
    borderTopColor: '#cccccc',
    paddingTop: 8,
    alignItems: 'center',
  },
  footerText: {
    fontFamily: 'Times-Roman',
    fontSize: 9.5,
    lineHeight: 1.4,
    color: '#444444',
    textAlign: 'center',
  },
  footerLink: {
    color: '#1155cc',
    textDecoration: 'underline',
  },
});

export const TaxCertificatePDF: React.FC<{ data: TaxCertificateData }> = ({
  data,
}) => {
  const headerSrc = loadImageAsDataUri('header.png');
  const signatureSrc = loadImageAsDataUri('signature.png');
  const sealSrc = loadImageAsDataUri('seal.png');

  const pronounPossessive = data.salutation === 'Mr.' ? 'his' : 'her';
  const monthlyNum = Number(data.monthly_amount) || 0;
  const yearlyTotalNum = monthlyNum * 12;
  const monthlyWords = formatNgultrumInWords(monthlyNum);
  const yearlyTotalWords = formatNgultrumInWords(yearlyTotalNum);
  const formattedDate = formatOfficialDate(data.issued_date);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Top & Body Content */}
        <View style={styles.contentArea}>
          <View style={styles.bodyWrapper}>
            {/* Letterhead Aligned with Body Margins */}
            {headerSrc && <Image src={headerSrc} style={styles.headerImage} />}

            {/* Reference Number & Issue Date */}
          <View style={styles.metaRow}>
            <Text>
              <Text style={styles.bold}>Ref. No.: </Text>
              {data.ref_number}
            </Text>
            <Text>
              <Text style={styles.bold}>Date: </Text>
              {formattedDate}
            </Text>
          </View>

          {/* Centered Underlined Heading */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>To Whom It May Concern</Text>
          </View>

          {/* Paragraph 1: Donor Identity, Monthly & 1-Year Total Contribution */}
          <Text style={styles.paragraph}>
            This is to certify that{' '}
            <Text style={styles.bold}>
              {data.salutation} {data.full_name}
            </Text>
            , bearing Citizenship Identity Card (CID) No.{' '}
            <Text style={styles.bold}>{data.cid_number}</Text>, has been
            contributing a monthly donation of{' '}
            <Text style={styles.bold}>
              Nu. {monthlyNum.toLocaleString('en-US')} ({monthlyWords})
            </Text>{' '}
            to Lhak-Sam, for the period{' '}
            <Text style={styles.bold}>{data.period_text}</Text>, amounting to a
            total contribution of{' '}
            <Text style={styles.bold}>
              Nu. {yearlyTotalNum.toLocaleString('en-US')} ({yearlyTotalWords})
            </Text>
            .
          </Text>

          {/* Paragraph 2: Standing Instruction & Tax Exemption Clause */}
          <Text style={styles.paragraph}>
            The contribution is remitted monthly to Lhak-Sam’s designated account
            via a Bank Standing Instruction (SI). This certificate is issued upon{' '}
            {pronounPossessive} request to support {pronounPossessive} tax
            exemption claim, subject to prevailing tax regulations and approval by
            the relevant authority.
          </Text>

          {/* Paragraph 3: Appreciation */}
          <Text style={styles.paragraph}>
            We sincerely appreciate {pronounPossessive} generosity and continued
            support towards the organization’s efforts in addressing HIV/AIDS and
            improving the well-being of affected communities in Bhutan.
          </Text>

          {/* Signature & Official Seal */}
          <View style={styles.signatureSection}>
            <View style={styles.signatoryBlock}>
              {signatureSrc && (
                <Image src={signatureSrc} style={styles.signatureImage} />
              )}
              <Text style={styles.bold}>Executive Director</Text>
              <Text>Lhak-Sam (BNP+)</Text>
            </View>

            {sealSrc && <Image src={sealSrc} style={styles.sealImage} />}
          </View>
          </View>
        </View>

        {/* Bottom Typed Footer */}

        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>
            CSOA Registration No.: CSOA/PBO-10, Tax Exempt Number: LAX-00012,
            Telephone: 02-3337687
          </Text>
          <Text style={styles.footerText}>
            Website:{' '}
            <Link src="http://lhaksam.org.bt" style={styles.footerLink}>
              http://lhaksam.org.bt
            </Link>{' '}
            Email:{' '}
            <Link src="mailto:lhaksamfund@gmail.com" style={styles.footerLink}>
              lhaksamfund@gmail.com
            </Link>
          </Text>
        </View>
      </Page>
    </Document>
  );
};
