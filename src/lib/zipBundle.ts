import JSZip from 'jszip';
import { generateReportPdfArrayBuffer } from './pdfReport';
import {
  generateComplexQueriesSql,
  generateFullReportMarkdown,
  generateMermaidErd,
  generateReadmeMd,
  generateSchemaDdlSql,
  generateSeedDmlSql,
} from './sqlGenerator';

export const ZIP_ENTRY_PATHS = [
  'README.md',
  'Laporan_RentalHub_DB.pdf',
  'docs/Laporan_RentalHub_DB.md',
  'docs/erd_rentalhub.mmd',
  'sql/01_schema_ddl.sql',
  'sql/02_seed_dml.sql',
  'sql/03_complex_queries.sql',
] as const;

export async function buildCompleteZip(): Promise<JSZip> {
  const zip = new JSZip();
  const root = zip.folder('RentalHub_Database_Package');
  if (!root) {
    throw new Error('Gagal membuat folder arsip ZIP.');
  }

  const pdfBuffer = generateReportPdfArrayBuffer();

  root.file('README.md', generateReadmeMd());
  root.file('Laporan_RentalHub_DB.pdf', pdfBuffer);
  root.file('docs/Laporan_RentalHub_DB.md', generateFullReportMarkdown());
  root.file('docs/erd_rentalhub.mmd', generateMermaidErd());
  root.file('sql/01_schema_ddl.sql', generateSchemaDdlSql());
  root.file('sql/02_seed_dml.sql', generateSeedDmlSql());
  root.file('sql/03_complex_queries.sql', generateComplexQueriesSql());

  return zip;
}

export async function downloadCompleteZip(
  filename = 'RentalHub_Database_Package.zip',
): Promise<void> {
  const zip = await buildCompleteZip();
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
