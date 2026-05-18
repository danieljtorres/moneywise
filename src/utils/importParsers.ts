/**
 * Import Parsers
 * Diccionario de entidades, formatos y parsers para importación de transacciones.
 *
 * ENTIDADES SOPORTADAS:
 *   Texto: Santander, Galicia, BBVA, HSBC, Nación, Macro, Naranja X, Mercado Pago, Uala, Genérico
 *   CSV/Excel: columnas flexibles con autodetección
 *
 * Para agregar una entidad nueva: agregar un objeto BankPattern a BANK_PATTERNS
 * y/o agregar un CsvProfile a CSV_PROFILES.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type ParsedTransactionType = "expense" | "income" | "transfer" | "unknown";

export interface ParsedRow {
  /** Identificador temporal para UI */
  _id: string;
  /** Fecha detectada (ISO YYYY-MM-DD) o vacía */
  date: string;
  /** Descripción/comercio detectado */
  description: string;
  /** Monto positivo */
  amount: number;
  /** Moneda detectada */
  currency: "ARS" | "USD" | "unknown";
  /** Tipo detectado */
  type: ParsedTransactionType;
  /** Nombre de entidad que matcheó */
  source: string;
  /** Línea original */
  raw: string;
  /** Si no pudo parsearse correctamente */
  parseError?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

let _idCounter = 0;
function mkId() {
  return `pr_${Date.now()}_${++_idCounter}`;
}

/** Convierte "1.234.567,89" o "1,234,567.89" a número */
function parseArgAmount(raw: string): number {
  const s = raw.trim().replace(/\s/g, "");
  // Formato argentino: punto como miles, coma como decimal
  if (/^\d{1,3}(\.\d{3})*(,\d+)?$/.test(s)) {
    return parseFloat(s.replace(/\./g, "").replace(",", "."));
  }
  // Formato internacional
  return parseFloat(s.replace(/,/g, ""));
}

/** Convierte DD/MM/YYYY → YYYY-MM-DD */
function parseArgDate(raw: string): string {
  const m = raw.trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (!m) return "";
  const [, d, mo, y] = m;
  const year = y.length === 2 ? `20${y}` : y;
  return `${year}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

/** Hoy en ISO */
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─── SMS / Text Patterns ──────────────────────────────────────────────────────

interface TextPattern {
  /** Descripción del patrón para debugging */
  label: string;
  regex: RegExp;
  /**
   * Extrae campos desde los grupos capturados del match.
   * Recibe el match completo y debe retornar un ParsedRow parcial.
   */
  extract: (m: RegExpMatchArray) => Partial<ParsedRow>;
}

interface BankProfile {
  /** Nombre de la entidad */
  bank: string;
  /** Moneda default de esta entidad */
  defaultCurrency: "ARS" | "USD";
  /** Patrones de texto/SMS */
  patterns: TextPattern[];
}

export const BANK_PROFILES: BankProfile[] = [
  // ── Santander ──────────────────────────────────────────────────────────────
  {
    bank: "Santander",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Débito/Crédito con comercio",
        // Santander: Debito $1.500,00 en MERCADOPAGO. Saldo: $12.345,00
        regex: /santander[:\s]+(d[eé]bito|cr[eé]dito|compra|consumo)\s+\$?([\d.,]+)\s+en\s+([^.]+)/i,
        extract: (m) => ({
          type: /débito|debito|compra|consumo/i.test(m[1]) ? "expense" : "income",
          amount: parseArgAmount(m[2]),
          description: m[3].trim(),
          currency: "ARS",
        }),
      },
      {
        label: "Transferencia recibida",
        // Santander: Transferencia recibida $5.000,00 de JUAN PEREZ
        regex: /santander[:\s]+transferencia\s+recibida\s+\$?([\d.,]+)\s+de\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: `Transferencia de ${m[2].trim()}`,
          currency: "ARS",
        }),
      },
      {
        label: "Transferencia enviada",
        regex: /santander[:\s]+transferencia\s+enviada\s+\$?([\d.,]+)\s+a\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: `Transferencia a ${m[2].trim()}`,
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Galicia ────────────────────────────────────────────────────────────────
  {
    bank: "Galicia",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Consumo con comercio",
        // Galicia: Consumo $1.200 en SUPERMERCADO COTO el 15/05
        regex: /galicia[:\s]+consumo\s+\$?([\d.,]+)\s+en\s+([^.el]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
      {
        label: "Acreditación de sueldo",
        regex: /galicia[:\s]+acreditaci[oó]n\s+de\s+sueldo\s+\$?([\d.,]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: "Acreditación de sueldo",
          currency: "ARS",
        }),
      },
      {
        label: "Transferencia recibida/enviada",
        regex: /galicia[:\s]+transferencia\s+(recibida|enviada)\s+\$?([\d.,]+)/i,
        extract: (m) => ({
          type: /recibida/i.test(m[1]) ? "income" : "expense",
          amount: parseArgAmount(m[2]),
          description: `Transferencia ${m[1].toLowerCase()}`,
          currency: "ARS",
        }),
      },
    ],
  },

  // ── BBVA ───────────────────────────────────────────────────────────────────
  {
    bank: "BBVA",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Compra con tarjeta",
        // BBVA: Compra aprobada $2.300,00 FARMACITY 15/05/2026
        regex: /bbva[:\s]+compra\s+aprobada\s+\$?([\d.,]+)\s+([A-Z][^\d\n]+?)(?:\s+(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?))?/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          date: m[3] ? parseArgDate(m[3]) : "",
          currency: "ARS",
        }),
      },
      {
        label: "Débito automático",
        regex: /bbva[:\s]+d[eé]bito\s+autom[aá]tico\s+\$?([\d.,]+)\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Macro ──────────────────────────────────────────────────────────────────
  {
    bank: "Macro",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Consumo tarjeta",
        regex: /macro[:\s]+consumo\s+tarjeta\s+\$?([\d.,]+)\s+en\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Banco Nación ───────────────────────────────────────────────────────────
  {
    bank: "Nación",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Débito",
        regex: /naci[oó]n[:\s]+d[eé]bito\s+\$?([\d.,]+)\s+en\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
      {
        label: "Acreditación",
        regex: /naci[oó]n[:\s]+acreditaci[oó]n\s+\$?([\d.,]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: "Acreditación",
          currency: "ARS",
        }),
      },
    ],
  },

  // ── HSBC ───────────────────────────────────────────────────────────────────
  {
    bank: "HSBC",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Consumo",
        regex: /hsbc[:\s]+consumo\s+\$?([\d.,]+)\s+en\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Naranja X ──────────────────────────────────────────────────────────────
  {
    bank: "Naranja X",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Compra",
        // Naranja X: Compraste $3.400 en PEDIDOSYA
        regex: /naranja\s*x?[:\s]+compraste\s+\$?([\d.,]+)\s+en\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
      {
        label: "Recarga",
        regex: /naranja\s*x?[:\s]+recarga\s+de\s+\$?([\d.,]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: "Recarga Naranja X",
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Mercado Pago ───────────────────────────────────────────────────────────
  {
    bank: "Mercado Pago",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Pago realizado",
        // Pagaste $1.200 en RAPPI
        regex: /pagaste\s+\$?([\d.,]+)\s+en\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
      {
        label: "Dinero recibido",
        // Recibiste $5.000 de Juan Pérez
        regex: /recibiste\s+\$?([\d.,]+)\s+de\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: `Recibido de ${m[2].trim()}`,
          currency: "ARS",
        }),
      },
      {
        label: "Dinero enviado",
        // Enviaste $2.000 a María
        regex: /enviaste\s+\$?([\d.,]+)\s+a\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: `Enviado a ${m[2].trim()}`,
          currency: "ARS",
        }),
      },
      {
        label: "Acreditación sueldo/ingreso",
        regex: /acreditamos\s+\$?([\d.,]+)\s+en\s+tu\s+cuenta/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: "Acreditación Mercado Pago",
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Uala ───────────────────────────────────────────────────────────────────
  {
    bank: "Uala",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Compra",
        regex: /ual[aá][:\s]+compraste\s+\$?([\d.,]+)\s+en\s+([^\n.]+)/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2].trim(),
          currency: "ARS",
        }),
      },
    ],
  },

  // ── Deel (USD) ─────────────────────────────────────────────────────────────
  {
    bank: "Deel",
    defaultCurrency: "USD",
    patterns: [
      {
        label: "Pago recibido",
        regex: /deel[:\s]+(?:payment|pago|paid)\s+(?:of\s+)?(?:USD\s+)?\$?([\d.,]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: "Pago Deel",
          currency: "USD",
        }),
      },
    ],
  },

  // ── Genérico (fallback) ────────────────────────────────────────────────────
  {
    bank: "Genérico",
    defaultCurrency: "ARS",
    patterns: [
      {
        label: "Débito/Gasto genérico",
        // Cualquier texto con $ y monto → gasto por default
        regex: /(?:d[eé]bito|gasto|compra|consumo|pag[oó])\s+(?:de\s+)?\$\s*([\d.,]+)(?:\s+en\s+([^\n.]+))?/i,
        extract: (m) => ({
          type: "expense",
          amount: parseArgAmount(m[1]),
          description: m[2]?.trim() ?? "Gasto",
          currency: "ARS",
        }),
      },
      {
        label: "Ingreso genérico",
        regex: /(?:ingreso|acreditaci[oó]n|dep[oó]sito|transferencia\s+recibida)\s+(?:de\s+)?\$\s*([\d.,]+)/i,
        extract: (m) => ({
          type: "income",
          amount: parseArgAmount(m[1]),
          description: "Ingreso",
          currency: "ARS",
        }),
      },
    ],
  },
];

// ─── Text Parser ──────────────────────────────────────────────────────────────

/**
 * Parsea un bloque de texto (uno o más SMS pegados) y retorna una lista
 * de transacciones detectadas.
 *
 * Estrategia: divide el texto en líneas/bloques, intenta matchear cada uno
 * contra todos los patrones de todos los bancos.
 */
export function parseTextInput(rawText: string): ParsedRow[] {
  const results: ParsedRow[] = [];
  // Divide por línea o por separador de mensajes comunes
  const blocks = rawText
    .split(/\n{2,}|---+|={3,}/)
    .map((b) => b.trim())
    .filter((b) => b.length > 5);

  for (const block of blocks) {
    let matched = false;
    for (const profile of BANK_PROFILES) {
      for (const pattern of profile.patterns) {
        const m = block.match(pattern.regex);
        if (m) {
          const extracted = pattern.extract(m);
          results.push({
            _id: mkId(),
            date: extracted.date ?? todayISO(),
            description: extracted.description ?? "",
            amount: extracted.amount ?? 0,
            currency: extracted.currency ?? profile.defaultCurrency,
            type: extracted.type ?? "unknown",
            source: `${profile.bank} · ${pattern.label}`,
            raw: block,
          });
          matched = true;
          break;
        }
      }
      if (matched) break;
    }

    if (!matched && /\$[\d.,]+/.test(block)) {
      // Tiene un monto pero no matcheó ningún patrón → fila con error
      const amtMatch = block.match(/\$\s*([\d.,]+)/);
      results.push({
        _id: mkId(),
        date: todayISO(),
        description: block.slice(0, 60),
        amount: amtMatch ? parseArgAmount(amtMatch[1]) : 0,
        currency: "ARS",
        type: "unknown",
        source: "Sin detectar",
        raw: block,
        parseError: "No se detectó el banco. Revisá el tipo y cuenta.",
      });
    }
  }

  return results;
}

// ─── CSV / Excel Profiles ─────────────────────────────────────────────────────

export interface CsvProfile {
  /** Nombre de la entidad/formato */
  name: string;
  /** Delimitador del CSV */
  delimiter: "," | ";" | "\t";
  /** Mapeo: columna en el archivo → campo interno */
  columns: {
    date?: string[];     // nombres posibles para la columna de fecha
    description?: string[];
    amount?: string[];   // monto absoluto (sin signo)
    debit?: string[];    // monto débito (gasto)
    credit?: string[];   // monto crédito (ingreso)
    type?: string[];     // columna de tipo (Débito/Crédito)
    currency?: string[];
  };
  /** Formato de fecha esperado */
  dateFormat: "DD/MM/YYYY" | "YYYY-MM-DD" | "MM/DD/YYYY" | "DD-MM-YYYY";
  /** Formato de número */
  numberFormat: "arg" | "intl"; // arg = . miles , decimal
}

export const CSV_PROFILES: CsvProfile[] = [
  {
    name: "Santander (extracto web)",
    delimiter: ";",
    columns: {
      date: ["Fecha", "fecha", "Date"],
      description: ["Descripción", "Descripcion", "Concepto", "concepto"],
      debit: ["Débito", "Debito", "Importe Débito"],
      credit: ["Crédito", "Credito", "Importe Crédito"],
    },
    dateFormat: "DD/MM/YYYY",
    numberFormat: "arg",
  },
  {
    name: "Galicia (Home Banking)",
    delimiter: ";",
    columns: {
      date: ["Fecha"],
      description: ["Descripción", "Descripcion", "Detalle"],
      amount: ["Importe", "importe"],
      type: ["Tipo", "tipo"],
    },
    dateFormat: "DD/MM/YYYY",
    numberFormat: "arg",
  },
  {
    name: "BBVA Net Cash",
    delimiter: ";",
    columns: {
      date: ["Fecha", "fecha operacion"],
      description: ["Concepto", "concepto", "Descripción"],
      debit: ["Débito", "Importe débito"],
      credit: ["Crédito", "Importe crédito"],
    },
    dateFormat: "DD/MM/YYYY",
    numberFormat: "arg",
  },
  {
    name: "Mercado Pago (actividad)",
    delimiter: ",",
    columns: {
      date: ["Fecha", "date", "Fecha de operación"],
      description: ["Descripción", "description", "Detalle"],
      amount: ["Monto neto", "monto_neto", "Amount", "Monto"],
      type: ["Tipo de operación", "tipo"],
    },
    dateFormat: "DD/MM/YYYY",
    numberFormat: "intl",
  },
  {
    name: "Formato propio (CSV genérico)",
    delimiter: ",",
    columns: {
      date: ["date", "fecha", "Date", "Fecha"],
      description: ["description", "descripcion", "note", "nota", "Descripción"],
      amount: ["amount", "monto", "importe", "Amount", "Monto"],
      type: ["type", "tipo", "Type", "Tipo"],
      currency: ["currency", "moneda", "Currency", "Moneda"],
    },
    dateFormat: "DD/MM/YYYY",
    numberFormat: "arg",
  },
];

// ─── CSV/Excel Parser ─────────────────────────────────────────────────────────

/**
 * Detecta el delimitador de un CSV analizando las primeras líneas.
 */
export function detectDelimiter(text: string): "," | ";" | "\t" {
  const sample = text.slice(0, 500);
  const counts = {
    ",": (sample.match(/,/g) ?? []).length,
    ";": (sample.match(/;/g) ?? []).length,
    "\t": (sample.match(/\t/g) ?? []).length,
  };
  if (counts[";"] >= counts[","] && counts[";"] >= counts["\t"]) return ";";
  if (counts["\t"] >= counts[","] && counts["\t"] >= counts[";"] ) return "\t";
  return ",";
}

/**
 * Parsea texto CSV en filas/columnas.
 */
export function parseCsvText(text: string, delimiter: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .map((line) => {
      // Manejo básico de comillas
      const cells: string[] = [];
      let cur = "";
      let inQuote = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuote = !inQuote;
        } else if (ch === delimiter && !inQuote) {
          cells.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    });
}

/**
 * Detecta qué CsvProfile encaja mejor con los headers del archivo.
 */
export function detectCsvProfile(headers: string[]): CsvProfile | null {
  const normalizedHeaders = headers.map((h) => h.toLowerCase().trim());

  let bestProfile: CsvProfile | null = null;
  let bestScore = 0;

  for (const profile of CSV_PROFILES) {
    let score = 0;
    const allCols = Object.values(profile.columns).flat();
    for (const col of allCols) {
      if (normalizedHeaders.includes(col.toLowerCase())) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestProfile = profile;
    }
  }

  return bestScore > 0 ? bestProfile : null;
}

/**
 * Convierte filas CSV ya parseadas + perfil a ParsedRow[].
 */
export function mapCsvRows(
  rows: string[][],
  profile: CsvProfile
): ParsedRow[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const dataRows = rows.slice(1);

  function findCol(candidates: string[] | undefined): number {
    if (!candidates) return -1;
    for (const c of candidates) {
      const idx = headers.indexOf(c.toLowerCase().trim());
      if (idx >= 0) return idx;
    }
    return -1;
  }

  const dateCol = findCol(profile.columns.date);
  const descCol = findCol(profile.columns.description);
  const amtCol = findCol(profile.columns.amount);
  const debitCol = findCol(profile.columns.debit);
  const creditCol = findCol(profile.columns.credit);
  const typeCol = findCol(profile.columns.type);
  const currencyCol = findCol(profile.columns.currency);

  const results: ParsedRow[] = [];

  for (const row of dataRows) {
    if (row.every((c) => !c)) continue; // fila vacía

    const rawDate = dateCol >= 0 ? row[dateCol] ?? "" : "";
    const parsedDate =
      profile.dateFormat === "YYYY-MM-DD"
        ? rawDate.slice(0, 10)
        : parseArgDate(rawDate);

    const description = descCol >= 0 ? row[descCol] ?? "" : "";

    let amount = 0;
    let type: ParsedTransactionType = "unknown";

    if (amtCol >= 0) {
      const rawAmt = row[amtCol] ?? "";
      const num =
        profile.numberFormat === "arg"
          ? parseArgAmount(rawAmt)
          : parseFloat(rawAmt.replace(/,/g, ""));
      amount = Math.abs(isNaN(num) ? 0 : num);
      // Si hay columna tipo, detectar
      if (typeCol >= 0) {
        const t = (row[typeCol] ?? "").toLowerCase();
        type = /d[eé]bito|gasto|egreso|cargo|compra/.test(t)
          ? "expense"
          : /cr[eé]dito|ingreso|dep[oó]sito|abono|acred/.test(t)
          ? "income"
          : "unknown";
      } else {
        // Si el número original era negativo → gasto
        const rawNum = parseFloat(rawAmt.replace(/\./g, "").replace(",", "."));
        type = rawNum < 0 ? "expense" : rawNum > 0 ? "income" : "unknown";
      }
    } else if (debitCol >= 0 || creditCol >= 0) {
      const debit = debitCol >= 0 ? parseArgAmount(row[debitCol] ?? "0") : 0;
      const credit = creditCol >= 0 ? parseArgAmount(row[creditCol] ?? "0") : 0;
      if (debit > 0) { amount = debit; type = "expense"; }
      else if (credit > 0) { amount = credit; type = "income"; }
    }

    const currency: "ARS" | "USD" | "unknown" =
      currencyCol >= 0
        ? /usd|dol/i.test(row[currencyCol] ?? "") ? "USD" : "ARS"
        : "ARS";

    results.push({
      _id: mkId(),
      date: parsedDate || todayISO(),
      description,
      amount,
      currency: currency === "unknown" ? "ARS" : currency,
      type,
      source: profile.name,
      raw: row.join(" | "),
      parseError:
        amount === 0 && !description
          ? "Fila sin datos suficientes"
          : undefined,
    });
  }

  return results;
}

// ─── Dictionary export (for UI display) ──────────────────────────────────────

export interface EntityDictEntry {
  bank: string;
  defaultCurrency: string;
  inputType: "SMS/Texto" | "CSV" | "Excel" | "SMS/Texto + CSV";
  patterns: number;
  example?: string;
}

export const ENTITY_DICTIONARY: EntityDictEntry[] = [
  ...BANK_PROFILES.filter((p) => p.bank !== "Genérico").map((p) => ({
    bank: p.bank,
    defaultCurrency: p.defaultCurrency,
    inputType: "SMS/Texto" as const,
    patterns: p.patterns.length,
    example: p.patterns[0]?.label,
  })),
  ...CSV_PROFILES.filter((p) => !p.name.startsWith("Formato propio")).map((p) => ({
    bank: p.name.split(" (")[0],
    defaultCurrency: "ARS",
    inputType: "CSV" as const,
    patterns: Object.keys(p.columns).length,
    example: p.name,
  })),
];
