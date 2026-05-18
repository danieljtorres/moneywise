/**
 * pdfTextParser.ts — shared (platform-neutral) PDF statement parsing logic.
 * Works on both web and native. Does NOT import pdfjs (text extraction is
 * done separately on each platform).
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ParsedTransaction {
  description: string;
  cuotaActual: number;
  cuotaTotal: number;
  amount: number;
  amountUsd?: number;
}

export interface ParsedPayment {
  date: string | null;          // ISO date e.g. "2026-04-01"
  description: string;          // "SU PAGO EN PESOS"
  amount: number;               // ARS amount
  tcRate?: number;              // tipo de cambio, e.g. 1420 (if USD was converted)
  usdAmount?: number;           // USD amount cleared, e.g. 77.86
}

export interface ParsedStatementData {
  closingDate: string | null;
  dueDate: string | null;
  nextClosingDate: string | null;
  nextDueDate: string | null;
  totalAmount: number | null;
  minPayment: number | null;
  totalUsd: number;
  interestAmount: number;
  punitoryAmount: number;
  ivaAmount: number;
  tnaRate: number | null;
  cuotasAVencer: Array<{ month: string; label: string; amount: number }>;
  transactions: ParsedTransaction[];
  payments: ParsedPayment[];            // pagos del resumen anterior que aparecen en este extracto
  debitInstruction: string | null;      // "DEBITAREMOS DE SU C.A.xxx LA SUMA DE $..."
  consumosTotal: number | null;
  bank: string | null;
  cardType: string | null;
  tarjetas?: string[];                  // tarjetas adicionales (para cuentas con múltiples plásticos)
}

// ── Date helpers ──────────────────────────────────────────────────────────────

const MONTH_ABBR: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5,
  jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10,
  nov: 11, dic: 12, dec: 12,
};

const MONTH_FULL: Record<string, string> = {
  enero: "01", february: "02", febrero: "02", marzo: "03", abril: "04",
  mayo: "05", junio: "06", julio: "07", agosto: "08",
  septiembre: "09", setiembre: "09", octubre: "10", noviembre: "11", diciembre: "12",
};

/** "23 Abr 26" or "23 Abr 2026" → "2026-04-23" */
function parseDate(s: string): string | null {
  const m = s.match(/(\d{1,2})\s+(\w+)\s+(\d{2,4})/i);
  if (!m) return null;
  const day = parseInt(m[1]);
  const key = m[2].toLowerCase().slice(0, 3);
  const month = MONTH_ABBR[key];
  if (!month) return null;
  const yr = parseInt(m[3]);
  const year = yr < 100 ? 2000 + yr : yr;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "Mayo/26" → { month: "2026-05", label: "Mayo/26" } */
function parseCuotaLabel(label: string): { month: string; label: string } | null {
  const m = label.match(/(\w+)\/(\d{2,4})/i);
  if (!m) return null;
  const key = m[1].toLowerCase();
  const num = MONTH_FULL[key];
  if (!num) return null;
  const yr = parseInt(m[2]);
  const year = yr < 100 ? 2000 + yr : yr;
  return { month: `${year}-${num}`, label };
}

/** "1.881.396,66" or "2204305,90" → number */
function parseARS(s: string): number {
  return parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0;
}

// ── Main text parser ──────────────────────────────────────────────────────────

/**
 * Parse extracted plain text from a PDF statement into structured data.
 * The text should be the concatenated text content of all pages, sorted by
 * y-position descending then x-position ascending (reading order).
 */
export function parseText(text: string): ParsedStatementData {
  const r: ParsedStatementData = {
    closingDate: null,
    dueDate: null,
    nextClosingDate: null,
    nextDueDate: null,
    totalAmount: null,
    minPayment: null,
    totalUsd: 0,
    interestAmount: 0,
    punitoryAmount: 0,
    ivaAmount: 0,
    tnaRate: null,
    cuotasAVencer: [],
    transactions: [],
    payments: [],
    debitInstruction: null,
    consumosTotal: null,
    bank: null,
    cardType: null,
  };

  // ── Detect bank and card type ──────────────────────────────────────────────
  if (/AMERICAN EXPRESS/i.test(text)) r.cardType = "Amex";
  if (/VISA/i.test(text)) r.cardType = "Visa";
  if (/MASTERCARD/i.test(text)) r.cardType = "Mastercard";
  if (/Santander/i.test(text)) r.bank = "Santander";
  if (/Galicia/i.test(text)) r.bank = "Galicia";
  if (/BBVA/i.test(text)) r.bank = "BBVA";
  if (/Naranja/i.test(text)) r.bank = "Naranja";
  if (/HSBC/i.test(text)) r.bank = "HSBC";

  // ── Dates: closing and due ─────────────────────────────────────────────────
  // AMEX: "CIERRE 23 Abr 26 VENCIMIENTO 05 May 26"
  const amexCierre = text.match(
    /CIERRE\s+(\d{1,2}\s+\w{3,4}\.?\s+\d{2,4})\s+VENCIMIENTO\s+(\d{1,2}\s+\w{3,4}\.?\s+\d{2,4})/i
  );
  if (amexCierre) {
    r.closingDate = parseDate(amexCierre[1]);
    r.dueDate = parseDate(amexCierre[2]);
  }

  // Visa: "CIERRE ACTUAL: 23 Abr 26"
  const visaCierre = text.match(/CIERRE ACTUAL:\s*(\d{1,2}\s+\w+\s+\d{2,4})/i);
  if (visaCierre && !r.closingDate) r.closingDate = parseDate(visaCierre[1]);

  // Visa: "PAGO MIN.$ PAGO MIN.U$S\n  DATE SALDO_ARS USD PAGO_MIN"
  const visaVtoBlock = text.match(
    /PAGO\s+MIN\.?\$\s+PAGO\s+MIN\.?U\$S\s+(\d{1,2}\s+\w+\s+\d{2,4})\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)/i
  );
  if (visaVtoBlock) {
    if (!r.dueDate) r.dueDate = parseDate(visaVtoBlock[1]);
    if (!r.totalAmount) r.totalAmount = parseARS(visaVtoBlock[2]);
    r.totalUsd = parseARS(visaVtoBlock[3]);
    if (!r.minPayment) r.minPayment = parseARS(visaVtoBlock[4]);
  }

  // ── Next closing / next due ────────────────────────────────────────────────
  const amexNextC = text.match(/Prox\.?Cierre:\s*(\d{1,2}\s+\w+\s+\d{2,4})/i);
  if (amexNextC) r.nextClosingDate = parseDate(amexNextC[1]);
  const amexNextV = text.match(/Prox\.?Vto\.?:\s*(\d{1,2}\s+\w+\s+\d{2,4})/i);
  if (amexNextV) r.nextDueDate = parseDate(amexNextV[1]);

  const visaNextC = text.match(/PROXIMO CIERRE\s+(\d{1,2}\s+\w+\s+\d{2,4})/i);
  if (visaNextC && !r.nextClosingDate) r.nextClosingDate = parseDate(visaNextC[1]);
  const visaNextV = text.match(/PROXIMO VTO\.?\s+(\d{1,2}\s+\w+\s+\d{2,4})/i);
  if (visaNextV && !r.nextDueDate) r.nextDueDate = parseDate(visaNextV[1]);

  // ── Total amount ───────────────────────────────────────────────────────────
  const saldoMatch = text.match(/SALDO ACTUAL\s+\$\s+([\d.,]+)/i);
  if (saldoMatch && !r.totalAmount) r.totalAmount = parseARS(saldoMatch[1]);

  const debitMatch = text.match(/LA SUMA DE\s+\$\s+([\d.,]+)/i);
  if (debitMatch && !r.totalAmount) r.totalAmount = parseARS(debitMatch[1]);

  if (!r.totalAmount) {
    const saldoFallback = text.match(/SALDO ACTUAL\s+([\d.,]+)/i);
    if (saldoFallback) r.totalAmount = parseARS(saldoFallback[1]);
  }

  // ── Min payment ────────────────────────────────────────────────────────────
  const pagoMinMatch = text.match(/PAGO MINIMO\s+\$?\s*([\d.,]+)/i);
  if (pagoMinMatch && !r.minPayment) {
    const val = parseARS(pagoMinMatch[1]);
    if (val > 0) r.minPayment = val;
  }

  // ── Interest, punitory, IVA ────────────────────────────────────────────────
  const interesesMatch = text.match(/INTERESES?\s+FINANCIACI[OÓ]N\s+\$\s*([\d.,]+)/i);
  if (interesesMatch) r.interestAmount = parseARS(interesesMatch[1]);

  const punitMatch = text.match(/PUNIT\w*\.?\s+PAG\w*\.?\s*MIN\w*\.?\s*ANTERIOR\s+\$\s*([\d.,]+)/i);
  if (punitMatch) r.punitoryAmount = parseARS(punitMatch[1]);

  const ivaMatch = text.match(/(?:DB\s+)?IVA\s+\$?\s*\d*%?\s*([\d.,]+)(?:\s+([\d.,]+))?/i);
  if (ivaMatch) r.ivaAmount = parseARS(ivaMatch[1]);

  // ── TNA rate ───────────────────────────────────────────────────────────────
  const tnaMatch = text.match(/TNA\s+\$?\s*([\d,]+)\s*%?/i);
  if (tnaMatch) r.tnaRate = parseARS(tnaMatch[1]);

  // ── Cuotas a vencer ────────────────────────────────────────────────────────
  const cuotasIdx = text.search(/Cuotas a vencer:?/i);
  if (cuotasIdx >= 0) {
    const section = text.slice(cuotasIdx, cuotasIdx + 500);
    const monthMatches = [...section.matchAll(/([A-Za-záéíóúüñ]+)\/(\d{2,4})/g)];
    const amountMatches = [...section.matchAll(/\$\s*([\d.,]+)/g)];
    for (let i = 0; i < Math.min(monthMatches.length, amountMatches.length); i++) {
      const amount = parseARS(amountMatches[i][1]);
      if (amount > 0) {
        const parsed = parseCuotaLabel(monthMatches[i][0]);
        if (parsed) r.cuotasAVencer.push({ ...parsed, amount });
      }
    }
  }

  // ── Total consumos ─────────────────────────────────────────────────────────
  const consumosMatch = text.match(/Total Consumos de .{3,50?}\s+([\d.,]+)\s+[\d.,]+\s*\*/i);
  if (consumosMatch) r.consumosTotal = parseARS(consumosMatch[1]);

  // ── Individual installment transactions ────────────────────────────────────
  // AMEX format: "* MERPAGO*INSUMOSACUAR C.05/06 69.758,30"
  const amexTxRx = /\*\s+([A-Z][A-Z0-9*]+)\s+C\.(\d{1,2})\/(\d{2})\s+([\d.,]+)/g;
  let m: RegExpExecArray | null;
  while ((m = amexTxRx.exec(text)) !== null) {
    const cuotaActual = parseInt(m[2]);
    const cuotaTotal = parseInt(m[3]);
    const amount = parseARS(m[4]);
    if (amount > 0 && cuotaTotal > 0) {
      r.transactions.push({ description: m[1].trim(), cuotaActual, cuotaTotal, amount });
    }
  }

  // Visa format: "ENTRADAUNO 4697 Cuota 06/06 67.200,00"
  const visaTxRx = /([A-ZÁÉÍÓÚÜÑ][A-Z0-9Á-Ú\s*-]{3,30?})\s+Cuota\s+(\d{1,2})\/(\d{2})\s+([\d.,]+)/g;
  while ((m = visaTxRx.exec(text)) !== null) {
    const desc = m[1].trim().replace(/\s+/g, " ").replace(/\s+\d+$/, "");
    const cuotaActual = parseInt(m[2]);
    const cuotaTotal = parseInt(m[3]);
    const amount = parseARS(m[4]);
    if (amount > 0 && cuotaTotal > 0 && desc.length >= 3) {
      r.transactions.push({ description: desc, cuotaActual, cuotaTotal, amount });
    }
  }

  // Sort by remaining cuotas ascending (closest to finish first)
  r.transactions.sort(
    (a, b) => (a.cuotaTotal - a.cuotaActual) - (b.cuotaTotal - b.cuotaActual)
  );

  return r;
}
