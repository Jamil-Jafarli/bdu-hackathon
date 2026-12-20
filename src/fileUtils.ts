import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

export type DocumentMetadata = { label: string; value: string };
export type BrandedDocumentOptions = {
  title?: string;
  reference?: string;
  subtitle?: string;
  metadata?: DocumentMetadata[];
  footer?: string;
};

function encodeRtf(value: string) {
  let result = '';
  for (const character of value) {
    const code = character.codePointAt(0)!;
    if (character === '\n') result += '\\par\n';
    else if (character === '\t') result += '\\tab ';
    else if (character === '\\' || character === '{' || character === '}') result += `\\${character}`;
    else if (code > 127) {
      if (code > 0xffff) {
        const offset = code - 0x10000;
        const high = 0xd800 + (offset >> 10);
        const low = 0xdc00 + (offset & 0x3ff);
        result += `\\u${high - 65536}?\\u${low - 65536}?`;
      } else {
        result += `\\u${code > 32767 ? code - 65536 : code}?`;
      }
    } else result += character;
  }
  return result;
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadRichText(text: string, filename: string) {
  const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0\\fnil Arial;}}\\viewkind4\\uc1\\pard\\f0\\fs24 ${encodeRtf(text)}}`;
  saveBlob(new Blob([rtf], { type: 'application/rtf' }), `${filename}.rtf`);
}

let logoRequest: Promise<ArrayBuffer> | undefined;

function loadLogo() {
  if (!logoRequest) {
    logoRequest = fetch('/assets/bdu-logo.png').then(response => {
      if (!response.ok) throw new Error('BDU loqosu yüklənə bilmədi.');
      return response.arrayBuffer();
    }).catch(error => {
      logoRequest = undefined;
      throw error;
    });
  }
  return logoRequest;
}

const invisibleBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function brandedHeader(logo: ArrayBuffer, subtitle: string) {
  return new Header({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [1500, 7500],
        borders: invisibleBorders,
        rows: [new TableRow({
          children: [
            new TableCell({
              width: { size: 18, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ children: [new ImageRun({ data: logo, type: 'png', transformation: { width: 72, height: 67 } })] })],
            }),
            new TableCell({
              width: { size: 82, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: 'BAKI DÖVLƏT UNİVERSİTETİ', bold: true, color: '806E3F', size: 30 })] }),
                new Paragraph({ children: [new TextRun({ text: subtitle, color: '7C8D87', size: 20 })] }),
              ],
            }),
          ],
        })],
      }),
      new Paragraph({
        spacing: { before: 140, after: 240 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'D8E3DE', space: 1 } },
        children: [],
      }),
    ],
  });
}

function metadataTable(metadata: DocumentMetadata[]) {
  if (!metadata.length) return [];
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [2600, 6800],
    borders: {
      ...invisibleBorders,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E4EBE7' },
    },
    rows: metadata.map(item => new TableRow({
      children: [
        new TableCell({ children: [new Paragraph({ spacing: { before: 80, after: 80 }, children: [new TextRun({ text: item.label, color: '84958D', size: 20 })] })] }),
        new TableCell({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 80, after: 80 }, children: [new TextRun({ text: item.value, color: '425B50', size: 20, bold: true })] })] }),
      ],
    })),
  }), new Paragraph({ spacing: { after: 160 }, children: [] })];
}

function bodyParagraph(line: string) {
  if (!line.trim()) return new Paragraph({ spacing: { after: 60 }, children: [] });
  const trimmed = line.trim();
  const heading = trimmed.length < 110 && /[A-ZƏÖÜĞÇŞİ0-9]/.test(trimmed) && trimmed === trimmed.toLocaleUpperCase('az-AZ');
  const signature = /^(?:İmza|Əməkdaş|Tələbə Xidmətləri Mərkəzi)\s*:/.test(trimmed);
  return new Paragraph({
    alignment: heading ? AlignmentType.CENTER : signature ? AlignmentType.RIGHT : AlignmentType.LEFT,
    spacing: { before: 60, after: 140, line: 310 },
    children: [new TextRun({
      text: line,
      bold: heading,
      color: heading ? '304E42' : '3F5149',
      size: heading ? 27 : 23,
    })],
  });
}

export async function downloadBrandedDocument(text: string, filename: string, options: BrandedDocumentOptions = {}) {
  const logo = await loadLogo();
  const cleanText = text.replace(/^BAKI DÖVLƏT UNİVERSİTETİ\s*\n+/i, '');
  const children = [
    ...(options.reference ? [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 160 }, children: [new TextRun({ text: options.reference, color: '7B8C84', size: 20 })] })] : []),
    ...metadataTable(options.metadata || []),
    ...(options.title ? [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 220 }, children: [new TextRun({ text: options.title, bold: true, color: '304E42', size: 30 })] })] : []),
    ...cleanText.split('\n').map(bodyParagraph),
  ];
  const document = new Document({
    creator: 'Bakı Dövlət Universiteti',
    title: options.title || filename,
    description: 'BDU rəsmi sənəd portalında yaradılmış sənəd',
    styles: { default: { document: { run: { font: 'Arial', size: 23, color: '3F5149' } } } },
    sections: [{
      properties: { page: { margin: { top: 900, right: 1100, bottom: 900, left: 1100 } } },
      headers: { default: brandedHeader(logo, options.subtitle || 'Rəsmi sənəd mübadiləsi') },
      footers: { default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 5, color: 'D8E3DE', space: 8 } },
          spacing: { before: 180 },
          children: [new TextRun({ text: options.footer || 'Bakı Dövlət Universiteti · Rəsmi sənəd mübadiləsi', color: '89988F', size: 18 })],
        })],
      }) },
      children,
    }],
  });
  const blob = await Packer.toBlob(document);
  saveBlob(blob, `${filename}.docx`);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}
