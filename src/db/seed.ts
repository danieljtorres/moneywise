import { db } from "./client";
import { accounts, accountAssets, categories, incomeSources, debts, creditCardStatements, goals, goalContributions } from "./schema";
import { generateId, nowISO } from "../utils/helpers";
import { sql } from "drizzle-orm";

export async function seedInitialData() {
  const existingAccounts = await db.select().from(accounts);
  if (existingAccounts.length > 0) return; // ya hay datos

  const now = nowISO();

  // ── Cuentas con saldos iniciales realistas ────────────────────────────────
  // assets: [{ ticker, initialBalance }]
  const accountsData: {
    id: string;
    name: string;
    owner: string;
    currency: string;
    type: string;
    initialBalance: number;
    institution?: string;
    assets: { ticker: string; initialBalance: number }[];
  }[] = [
    // ── Daniel – digitales USD ──
    {
      id: "acc_deel",       name: "Deel USD",           owner: "Daniel",    currency: "USD", type: "wallet",
      institution: "Deel",
      initialBalance: 2_450,
      assets: [{ ticker: "USD", initialBalance: 2_450 }],
    },
    {
      id: "acc_wise",       name: "Wise USD",           owner: "Daniel",    currency: "USD", type: "wallet",
      institution: "Wise",
      initialBalance: 850,
      assets: [{ ticker: "USD", initialBalance: 850 }],
    },
    {
      id: "acc_efectivo_usd", name: "Efectivo USD",     owner: "Daniel",    currency: "USD", type: "cash",
      initialBalance: 320,
      assets: [{ ticker: "USD", initialBalance: 320 }],
    },
    // ── Daniel – pesos ──
    {
      id: "acc_efectivo_ars", name: "Efectivo ARS",     owner: "Daniel",    currency: "ARS", type: "cash",
      initialBalance: 85_000,
      assets: [{ ticker: "ARS", initialBalance: 85_000 }],
    },
    {
      id: "acc_santander_ars", name: "Banco Santander ARS", owner: "Daniel", currency: "ARS", type: "bank",
      institution: "Santander",
      initialBalance: 3_850_000, // May 2026: cobro USD → ARS, pagó AMEX $2.2M + Visa Santander $2.4M
      assets: [{ ticker: "ARS", initialBalance: 3_850_000 }],
    },
    {
      id: "acc_visa_dbto",  name: "Visa Débito Santander", owner: "Daniel", currency: "ARS", type: "card",
      institution: "Santander",
      initialBalance: 0,
      assets: [{ ticker: "ARS", initialBalance: 0 }],
    },
    // ── Alejandra ──
    {
      id: "acc_ale_ars",    name: "Cuenta Alejandra ARS", owner: "Alejandra", currency: "ARS", type: "bank",
      institution: "Galicia",
      initialBalance: 2_980_000, // May 2026: sueldo mayo, pagó Visa Galicia $1.88M en mayo
      assets: [{ ticker: "ARS", initialBalance: 2_980_000 }],
    },
    {
      id: "acc_ale_usd",    name: "Efectivo USD Alejandra", owner: "Alejandra", currency: "USD", type: "cash",
      initialBalance: 180,
      assets: [{ ticker: "USD", initialBalance: 180 }],
    },
    // ── Inversiones ──
    {
      id: "acc_broker",     name: "Broker / Inversiones", owner: "Daniel",  currency: "USD", type: "broker",
      institution: "PPI",
      initialBalance: 5_800,
      assets: [{ ticker: "USD", initialBalance: 5_800 }],
    },
    // ── Multi-asset: billetera cripto ──
    {
      id: "acc_crypto",     name: "Billetera Crypto",   owner: "Daniel",    currency: "USDT", type: "wallet",
      institution: "Binance",
      initialBalance: 1_250,
      assets: [
        { ticker: "USDT", initialBalance: 1_250 },
        { ticker: "USDC", initialBalance: 320   },
        { ticker: "ARS",  initialBalance: 15_000 },
        { ticker: "BTC",  initialBalance: 0.0045 },
      ],
    },
  ];

  for (const a of accountsData) {
    await db.insert(accounts).values({
      id: a.id,
      name: a.name,
      owner: a.owner,
      currency: a.currency,
      type: a.type,
      initialBalance: a.initialBalance,
      institution: a.institution ?? null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    } as any);

    for (const asset of a.assets) {
      await db.run(sql`
        INSERT OR IGNORE INTO account_assets (id, account_id, ticker, initial_balance, created_at)
        VALUES (${`aa_${a.id}_${asset.ticker}`}, ${a.id}, ${asset.ticker}, ${asset.initialBalance}, ${now})
      `);
    }
  }

  // ── Categorías de gastos ───────────────────────────────────────────────────
  const expenseCategories = [
    { name: "Alquiler",        icon: "🏠" },
    { name: "Expensas",        icon: "🏢" },
    { name: "Supermercado",    icon: "🛒" },
    { name: "Restaurantes",    icon: "🍽️" },
    { name: "Delivery",        icon: "🛵" },
    { name: "Transporte",      icon: "🚗" },
    { name: "Deportes",        icon: "🏃" },
    { name: "Salud",           icon: "💊" },
    { name: "Servicios",       icon: "💡" },
    { name: "Streaming",       icon: "📺" },
    { name: "Entretenimiento", icon: "🎉" },
    { name: "Ropa",            icon: "👕" },
    { name: "Educación",       icon: "📚" },
    { name: "Viajes",          icon: "✈️" },
    { name: "Otros",           icon: "📦" },
  ];
  for (const cat of expenseCategories) {
    await db.insert(categories).values({
      id: generateId(), name: cat.name, type: "expense", icon: cat.icon,
      isFixed: false, isArchived: false, createdAt: now, updatedAt: now,
    } as any);
  }

  const incomeCategories = [
    { name: "Salario",                  icon: "💼", isFixed: true  },
    { name: "Freelance",                icon: "💻", isFixed: false },
    { name: "Dividendos / Inversiones", icon: "📈", isFixed: false },
    { name: "Reembolso",                icon: "🔄", isFixed: false },
    { name: "Otros ingresos",           icon: "💰", isFixed: false },
  ];
  for (const cat of incomeCategories) {
    await db.insert(categories).values({
      id: generateId(), name: cat.name, type: "income", icon: cat.icon,
      isFixed: cat.isFixed, isArchived: false, createdAt: now, updatedAt: now,
    } as any);
  }

  // ── Fuentes de ingreso ─────────────────────────────────────────────────────
  for (const s of [
    { name: "Banco RD",        owner: "Daniel",    defaultCurrency: "USD" },
    { name: "Trabajo 2",       owner: "Daniel",    defaultCurrency: "USD" },
    { name: "Sueldo Alejandra", owner: "Alejandra", defaultCurrency: "ARS" },
  ] as const) {
    await db.insert(incomeSources).values({
      id: generateId(), name: s.name, owner: s.owner,
      defaultCurrency: s.defaultCurrency, isActive: true, createdAt: now, updatedAt: now,
    } as any);
  }

  // ── Objetivos / Metas ─────────────────────────────────────────────────────
  const goalViaje  = "seed_goal_viaje";
  const goalEmerg  = "seed_goal_emerg";
  const goalMac    = "seed_goal_mac";

  await db.insert(goals).values([
    {
      id: goalViaje,
      name: "Viaje Europa 2027",
      type: "viaje",
      status: "in_progress",
      owner: "Shared",
      currency: "USD",
      targetAmount: 8_000,
      currentAmount: 3_200,
      deadline: "2027-03-01",
      icon: "✈️",
      color: "#4A90D9",
      notes: "Vuelos + 15 noches hotel",
      createdAt: now,
      updatedAt: now,
    } as any,
    {
      id: goalEmerg,
      name: "Fondo de emergencia",
      type: "emergencia",
      status: "in_progress",
      owner: "Daniel",
      currency: "ARS",
      targetAmount: 5_000_000,
      currentAmount: 3_500_000,
      deadline: "2026-12-31",
      icon: "🛡️",
      color: "#00C897",
      notes: "6 meses de gastos",
      createdAt: now,
      updatedAt: now,
    } as any,
    {
      id: goalMac,
      name: "MacBook Pro M4",
      type: "compra",
      status: "in_progress",
      owner: "Daniel",
      currency: "ARS",
      targetAmount: 2_800_000,
      currentAmount: 2_200_000,
      deadline: "2026-07-31",
      icon: "💻",
      color: "#8B5CF6",
      notes: "Modelo 16' 24GB RAM",
      createdAt: now,
      updatedAt: now,
    } as any,
  ]);

  // Contribuciones para mostrar historial
  await db.insert(goalContributions).values([
    { id: "gc_viaje_1",  goalId: goalViaje, date: "2026-01-15", amount: 800,       note: "Ahorro enero",   createdAt: now },
    { id: "gc_viaje_2",  goalId: goalViaje, date: "2026-02-15", amount: 800,       note: "Ahorro febrero", createdAt: now },
    { id: "gc_viaje_3",  goalId: goalViaje, date: "2026-03-15", amount: 800,       note: "Ahorro marzo",   createdAt: now },
    { id: "gc_viaje_4",  goalId: goalViaje, date: "2026-04-15", amount: 800,       note: "Ahorro abril",   createdAt: now },
    { id: "gc_emerg_1",  goalId: goalEmerg, date: "2026-01-10", amount: 800_000,   note: "Bono enero",     createdAt: now },
    { id: "gc_emerg_2",  goalId: goalEmerg, date: "2026-02-10", amount: 600_000,   note: "Ahorro feb",     createdAt: now },
    { id: "gc_emerg_3",  goalId: goalEmerg, date: "2026-03-10", amount: 700_000,   note: "Ahorro marzo",   createdAt: now },
    { id: "gc_emerg_4",  goalId: goalEmerg, date: "2026-04-10", amount: 400_000,   note: "Ahorro abril",   createdAt: now },
    { id: "gc_emerg_5",  goalId: goalEmerg, date: "2026-05-05", amount: 1_000_000, note: "Cobro mayo",     createdAt: now },
    { id: "gc_mac_1",    goalId: goalMac,   date: "2026-02-20", amount: 900_000,   note: "Separé cuota",   createdAt: now },
    { id: "gc_mac_2",    goalId: goalMac,   date: "2026-03-20", amount: 700_000,   note: "Cuota 2",        createdAt: now },
    { id: "gc_mac_3",    goalId: goalMac,   date: "2026-04-20", amount: 600_000,   note: "Cuota 3",        createdAt: now },
  ] as any[]);

  // ── Deudas regulares (no tarjetas) ───────────────────────────────────────
  await db.insert(debts).values([
    {
      id: "seed_debt_auto",
      name: "Préstamo Auto — Santander",
      type: "personal_loan",
      status: "active",
      owner: "Daniel",
      currency: "ARS",
      originalAmount: 5_400_000,
      currentBalance: 4_275_000,   // 8/36 cuotas pagadas
      interestRate: 68.00,
      installmentsTotal: 36,
      installmentsPaid: 9,
      installmentAmount: 258_500,
      startDate: "2025-09-01",
      endDate: "2028-09-01",
      nextDueDate: "2026-06-01",
      lender: "Santander",
      linkedAccountId: "acc_santander_ars",
      notes: "Volkswagen Polo 2024",
      createdAt: now,
      updatedAt: now,
    } as any,
    {
      id: "seed_debt_electro",
      name: "Cuotas TV Samsung 65'",
      type: "installment_plan",
      status: "active",
      owner: "Daniel",
      currency: "ARS",
      originalAmount: 576_000,
      currentBalance: 432_000,     // 3/12 cuotas pagadas
      interestRate: 0,
      installmentsTotal: 12,
      installmentsPaid: 3,
      installmentAmount: 48_000,
      startDate: "2026-02-01",
      endDate: "2027-02-01",
      nextDueDate: "2026-06-05",
      lender: "Frávega",
      notes: "Plan Ahora 12",
      createdAt: now,
      updatedAt: now,
    } as any,
    {
      id: "seed_debt_mp",
      name: "MercadoPago — Moto",
      type: "mp_loan",
      status: "active",
      owner: "Alejandra",
      currency: "ARS",
      originalAmount: 840_000,
      currentBalance: 560_000,
      interestRate: 72.00,
      installmentsTotal: 24,
      installmentsPaid: 8,
      installmentAmount: 46_200,
      startDate: "2025-10-01",
      endDate: "2027-10-01",
      nextDueDate: "2026-06-01",
      lender: "MercadoPago",
      notes: "Honda Wave 110",
      createdAt: now,
      updatedAt: now,
    } as any,
  ]);

  // ── Tarjetas de crédito ───────────────────────────────────────────────────
  const amexId    = "seed_debt_amex";
  const visaStId  = "seed_debt_visa_st";
  const visaGalId = "seed_debt_visa_gal";

  await db.insert(debts).values([
    // ── AMEX Santander – Daniel ───────────────────────────────────────────
    {
      id: amexId,
      name: "AMEX Santander",
      type: "credit_card_statement",
      status: "active",
      owner: "Daniel",
      currency: "ARS",
      originalAmount: 15_794_000,   // límite de compra
      currentBalance: 1_428_659,    // estimado período abierto mayo 2026
      interestRate: 83.70,
      installmentsPaid: 0,
      startDate: "2022-06-01",
      lender: "Santander",
      linkedAccountId: "acc_santander_ars",
      closingDay: 23,
      dueDay: 5,
      notes: "American Express – Cuenta 976379924 | TEM 6.879% | TORRES G DANIEL D",
      createdAt: now,
      updatedAt: now,
    } as any,
    // ── Visa Santander – Daniel (+ Alejandra adicional) ──────────────────
    {
      id: visaStId,
      name: "Visa Santander",
      type: "credit_card_statement",
      status: "active",
      owner: "Daniel",
      currency: "ARS",
      originalAmount: 0,            // límite en USD (U$S 10.357)
      currentBalance: 3_237_364,    // $2.137.363 restante de abril + ~$1.1M mayo abierto
      interestRate: 83.70,
      installmentsPaid: 0,
      startDate: "2022-06-01",
      lender: "Santander",
      linkedAccountId: "acc_santander_ars",
      closingDay: 23,
      dueDay: 4,
      notes: "Visa Internacional – Límite U$S 10.357 | Cuenta 976343046 | Tarjetas: 7447/6256 (Daniel), 7894/7470 (Alejandra)",
      createdAt: now,
      updatedAt: now,
    } as any,
    // ── Visa Galicia Classic – Alejandra ──────────────────────────────────
    {
      id: visaGalId,
      name: "Visa Galicia Classic",
      type: "credit_card_statement",
      status: "active",
      owner: "Alejandra",
      currency: "ARS",
      originalAmount: 4_000_000,    // límite de compra
      currentBalance: 1_148_879,    // estimado período abierto mayo 2026
      interestRate: 86.51,
      installmentsPaid: 0,
      startDate: "2021-03-01",
      lender: "Galicia",
      linkedAccountId: "acc_ale_ars",
      closingDay: 23,
      dueDay: 4,
      notes: "Visa Classic – Cuenta 1135675396 | REQUENA RODRIGUEZ ALEJANDRA | TEM 7.110%",
      createdAt: now,
      updatedAt: now,
    } as any,
  ]);

  // ── Resúmenes de tarjetas ─────────────────────────────────────────────────
  const stmt = (data: object) => JSON.stringify(data);

  // ── Resúmenes: AMEX Santander ─────────────────────────────────────────────
  await db.insert(creditCardStatements).values([
    // Marzo 2026 – emulado, pagado en tiempo
    {
      id: "stmt_amex_mar26",
      debtId: amexId,
      month: "2026-03",
      closingDate: "2026-03-19",
      dueDate: "2026-04-07",
      totalAmount: 1_817_509.76,
      minPayment: 181_751.00,
      paidAmount: 1_817_509.76,
      paymentStatus: "paid",
      parsedData: stmt({
        closingDate: "2026-03-19", dueDate: "2026-04-07",
        nextClosingDate: "2026-04-23", nextDueDate: "2026-05-05",
        totalAmount: 1_817_509.76, minPayment: 181_751.00, totalUsd: 0,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 83.70,
        cuotasAVencer: [
          { month: "2026-04", label: "Abril/26",  amount: 228_658.71 },
          { month: "2026-05", label: "Mayo/26",   amount: 228_658.71 },
          { month: "2026-06", label: "Junio/26",  amount: 42_235.41  },
        ],
        transactions: [
          { description: "MERPAGO*INSUMOSACUAR",  cuotaActual: 4, cuotaTotal: 6,  amount: 69_758.30  },
          { description: "MERPAGO*INTELAID",      cuotaActual: 4, cuotaTotal: 6,  amount: 116_665.00 },
          { description: "MERPAGO*MERCADOLIBRE",  cuotaActual: 3, cuotaTotal: 6,  amount: 42_235.41  },
          { description: "MERPAGO*GRAFIZONA",     cuotaActual: 2, cuotaTotal: 3,  amount: 14_966.66  },
          { description: "EDENOR SA",             cuotaActual: 1, cuotaTotal: 1,  amount: 390_000.00 },
          { description: "SEGUROS SUDAMERICAN",   cuotaActual: 1, cuotaTotal: 1,  amount: 174_311.59 },
          { description: "MERPAGO*CYBERPADEL",    cuotaActual: 1, cuotaTotal: 1,  amount: 87_950.00  },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 113_799.61 },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 40_413.32  },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 150_000.00 },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 52_981.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 34_592.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 40_102.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 28_022.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 84_552.00  },
          { description: "MERPAGO*MERCADOLIBRE",  cuotaActual: 1, cuotaTotal: 1,  amount: 132_288.00 },
          { description: "MERPAGO*RES",           cuotaActual: 1, cuotaTotal: 1,  amount: 67_482.00  },
          { description: "MERPAGO*RES",           cuotaActual: 1, cuotaTotal: 1,  amount: 42_900.00  },
          { description: "AUTOPISTAS URBANAS",    cuotaActual: 1, cuotaTotal: 1,  amount: 5_973.67   },
          { description: "AUTOPISTAS URBANAS",    cuotaActual: 1, cuotaTotal: 1,  amount: 12_676.35  },
          { description: "SUSCRIPCIONES 365",     cuotaActual: 1, cuotaTotal: 1,  amount: 23_409.00  },
          { description: "KIDDO PRINCIPAL",       cuotaActual: 1, cuotaTotal: 1,  amount: 26_000.00  },
          { description: "MERPAGO*SBSLIBRERIAS",  cuotaActual: 1, cuotaTotal: 1,  amount: 19_304.00  },
          { description: "MERPAGO*DRIVERSPC",     cuotaActual: 1, cuotaTotal: 1,  amount: 11_000.00  },
          { description: "MERPAGO*ORIOL",         cuotaActual: 1, cuotaTotal: 1,  amount: 18_000.00  },
        ],
        consumosTotal: 1_817_509.76, bank: "Santander", cardType: "Amex",
      }),
      createdAt: now,
    } as any,
    // Abril 2026 – REAL (PDF), débito automático completo el 5/5
    {
      id: "stmt_amex_abr26",
      debtId: amexId,
      month: "2026-04",
      closingDate: "2026-04-23",
      dueDate: "2026-05-05",
      totalAmount: 2_204_305.90,
      minPayment: 0,
      paidAmount: 2_204_305.90,
      paymentStatus: "paid",
      parsedData: stmt({
        closingDate: "2026-04-23", dueDate: "2026-05-05",
        nextClosingDate: "2026-05-21", nextDueDate: "2026-06-02",
        totalAmount: 2_204_305.90, minPayment: 0, totalUsd: 0,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 83.70,
        cuotasAVencer: [
          { month: "2026-05", label: "Mayo/26",  amount: 228_658.71 },
          { month: "2026-06", label: "Junio/26", amount: 42_235.41  },
        ],
        transactions: [
          // Cuotas de compras anteriores
          { description: "MERPAGO*INSUMOSACUAR",  cuotaActual: 5, cuotaTotal: 6,  amount: 69_758.30  },
          { description: "MERPAGO*INTELAID",      cuotaActual: 5, cuotaTotal: 6,  amount: 116_665.00 },
          { description: "MERPAGO*MERCADOLIBRE",  cuotaActual: 4, cuotaTotal: 6,  amount: 42_235.41  },
          { description: "MERPAGO*GRAFIZONA",     cuotaActual: 3, cuotaTotal: 3,  amount: 14_966.66  },
          // Consumos del período
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 52_981.00  },
          { description: "KIDDO PRINCIPAL",       cuotaActual: 1, cuotaTotal: 1,  amount: 26_000.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 15_332.52  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 34_592.00  },
          { description: "MERPAGO*ORIOL",         cuotaActual: 1, cuotaTotal: 1,  amount: 18_000.00  },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 113_799.61 },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 40_413.32  },
          { description: "EDENOR SA",             cuotaActual: 1, cuotaTotal: 1,  amount: 428_321.15 },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 166_139.39 },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 15_112.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 28_022.00  },
          { description: "MERPAGO*MERCADOLIBRE",  cuotaActual: 1, cuotaTotal: 1,  amount: 132_288.00 },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 40_102.00  },
          { description: "MERPAGO*RES",           cuotaActual: 1, cuotaTotal: 1,  amount: 67_482.00  },
          { description: "MERPAGO*DRIVERSPC",     cuotaActual: 1, cuotaTotal: 1,  amount: 11_000.00  },
          { description: "MERPAGO*SBSLIBRERIAS",  cuotaActual: 1, cuotaTotal: 1,  amount: 19_304.00  },
          { description: "SUSCRIPCIONES 365",     cuotaActual: 1, cuotaTotal: 1,  amount: 23_409.00  },
          { description: "SEGUROS SUDAMERICAN",   cuotaActual: 1, cuotaTotal: 1,  amount: 174_311.59 },
          { description: "MERPAGO*CYBERPADEL",    cuotaActual: 1, cuotaTotal: 1,  amount: 87_950.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 70_380.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 26_637.00  },
          { description: "MERPAGO*EDICIONESCON",  cuotaActual: 1, cuotaTotal: 1,  amount: 18_288.00  },
          { description: "AUTOPISTAS URBANAS",    cuotaActual: 1, cuotaTotal: 1,  amount: 5_973.67   },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 84_552.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 40_277.50  },
          { description: "MERPAGO*RES",           cuotaActual: 1, cuotaTotal: 1,  amount: 42_900.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 10_576.50  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 28_432.64  },
          { description: "MERPAGO*RES",           cuotaActual: 1, cuotaTotal: 1,  amount: 94_376.29  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 39_922.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 12_146.50  },
          { description: "AUTOPISTAS URBANAS",    cuotaActual: 1, cuotaTotal: 1,  amount: 12_676.35  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 87_558.50  },
          // Notas de crédito (devoluciones)
          { description: "NC MERPAGO*EDICIONESCON", cuotaActual: 1, cuotaTotal: 1, amount: -18_288.00 },
          { description: "NC DEVOLUCION",           cuotaActual: 1, cuotaTotal: 1, amount: -23_000.00 },
          { description: "NC DEVOLUCION",           cuotaActual: 1, cuotaTotal: 1, amount: -18_288.00 },
          { description: "NC DEVOLUCION",           cuotaActual: 1, cuotaTotal: 1, amount: -49_000.00 },
        ],
        consumosTotal: 2_312_881.90, bank: "Santander", cardType: "Amex",
        payments: [
          { date: "2026-04-07", description: "SU PAGO EN PESOS", amount: 1_817_509.76 },
        ],
        debitInstruction: "DEBITAREMOS DE SU C.C.00000000586414 LA SUMA DE $ 2.204.305,90",
      }),
      createdAt: now,
    } as any,
    // Mayo 2026 – emulado, período abierto (cierra 21/5)
    {
      id: "stmt_amex_may26",
      debtId: amexId,
      month: "2026-05",
      closingDate: "2026-05-21",
      dueDate: "2026-06-02",
      totalAmount: 1_428_659.00,
      minPayment: 142_866.00,
      paidAmount: 0,
      paymentStatus: "pending",
      parsedData: stmt({
        closingDate: "2026-05-21", dueDate: "2026-06-02",
        nextClosingDate: "2026-06-23", nextDueDate: "2026-07-07",
        totalAmount: 1_428_659.00, minPayment: 142_866.00, totalUsd: 0,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 83.70,
        cuotasAVencer: [
          { month: "2026-06", label: "Junio/26", amount: 42_235.41 },
        ],
        transactions: [
          // Últimas cuotas de installments activos
          { description: "MERPAGO*INSUMOSACUAR",  cuotaActual: 6, cuotaTotal: 6,  amount: 69_758.30  },
          { description: "MERPAGO*MERCADOLIBRE",  cuotaActual: 5, cuotaTotal: 6,  amount: 42_235.41  },
          // Consumos mayo 1-18
          { description: "EDENOR SA",             cuotaActual: 1, cuotaTotal: 1,  amount: 438_000.00 },
          { description: "SEGUROS SUDAMERICAN",   cuotaActual: 1, cuotaTotal: 1,  amount: 174_311.59 },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 68_420.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 43_200.00  },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 134_500.00 },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 38_900.00  },
          { description: "MERPAGO*CYBERPADEL",    cuotaActual: 1, cuotaTotal: 1,  amount: 87_950.00  },
          { description: "SUSCRIPCIONES 365",     cuotaActual: 1, cuotaTotal: 1,  amount: 23_409.00  },
          { description: "MERPAGO*RES",           cuotaActual: 1, cuotaTotal: 1,  amount: 55_000.00  },
          { description: "AUTOPISTAS URBANAS",    cuotaActual: 1, cuotaTotal: 1,  amount: 7_450.00   },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 72_300.00  },
          { description: "MERPAGO*CARREFOUR",     cuotaActual: 1, cuotaTotal: 1,  amount: 88_600.00  },
          { description: "KIDDO PRINCIPAL",       cuotaActual: 1, cuotaTotal: 1,  amount: 26_000.00  },
          { description: "MERPAGO*ORIOL",         cuotaActual: 1, cuotaTotal: 1,  amount: 18_000.00  },
          { description: "RAPPI",                 cuotaActual: 1, cuotaTotal: 1,  amount: 48_825.70  },
        ],
        consumosTotal: 1_428_659.00, bank: "Santander", cardType: "Amex",
      }),
      createdAt: now,
    } as any,
  ]);

  // ── Resúmenes: Visa Santander ─────────────────────────────────────────────
  await db.insert(creditCardStatements).values([
    // Marzo 2026 – emulado, pagado completo (incl. U$S 77.86 debitados a TC ~1420)
    {
      id: "stmt_visa_st_mar26",
      debtId: visaStId,
      month: "2026-03",
      closingDate: "2026-03-19",
      dueDate: "2026-04-06",
      totalAmount: 2_486_094.92,
      minPayment: 248_610.00,
      paidAmount: 2_486_094.92,
      paymentStatus: "paid",
      parsedData: stmt({
        closingDate: "2026-03-19", dueDate: "2026-04-06",
        nextClosingDate: "2026-04-23", nextDueDate: "2026-05-04",
        totalAmount: 2_486_094.92, minPayment: 248_610.00, totalUsd: 77.86,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 83.70,
        cuotasAVencer: [
          { month: "2026-04", label: "Abril/26",     amount: 334_485.35 },
          { month: "2026-05", label: "Mayo/26",      amount: 334_485.35 },
          { month: "2026-06", label: "Junio/26",     amount: 225_092.37 },
          { month: "2026-07", label: "Julio/26",     amount: 201_759.21 },
          { month: "2026-08", label: "Agosto/26",    amount: 85_092.60  },
          { month: "2026-09", label: "Setiembre/26", amount: 48_640.11  },
        ],
        transactions: [
          // Tarjeta 7447 – Daniel
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 705_000.00 },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 158_653.20 },
          { description: "SHELL",                    cuotaActual: 1, cuotaTotal: 1,  amount: 110_022.00 },
          { description: "PERSONAL",                 cuotaActual: 1, cuotaTotal: 1,  amount: 259_669.33 },
          { description: "DISNEY PLUS",              cuotaActual: 1, cuotaTotal: 1,  amount: 18_399.00  },
          { description: "SUSC CLUB LA NAC",         cuotaActual: 1, cuotaTotal: 1,  amount: 29_072.00  },
          { description: "DLO*PEDIDOSYA LA BIRRA",   cuotaActual: 1, cuotaTotal: 1,  amount: 39_789.00  },
          { description: "Crunchyroll LLC",          cuotaActual: 1, cuotaTotal: 1,  amount: 7_379.79   },
          { description: "DLO*PEDIDOSYA BIG PONS",   cuotaActual: 1, cuotaTotal: 1,  amount: 27_724.50  },
          { description: "DLO*PASE ALUMNO SUPERPROF",cuotaActual: 1, cuotaTotal: 1,  amount: 8_999.00   },
          { description: "MERPAGO*RES",              cuotaActual: 1, cuotaTotal: 1,  amount: 38_751.02  },
          { description: "CAJA SEGUROS-ATM",         cuotaActual: 1, cuotaTotal: 1,  amount: 23_671.00  },
          { description: "DLO*PEDIDOSYA MCDONALD",   cuotaActual: 1, cuotaTotal: 1,  amount: 31_849.00  },
          { description: "MERPAGO*LUISIGNACIOQU",    cuotaActual: 1, cuotaTotal: 1,  amount: 67_000.00  },
          { description: "MERPAGO*DANIELBAKERY",     cuotaActual: 1, cuotaTotal: 1,  amount: 11_500.00  },
          { description: "LOBO CAFE",                cuotaActual: 1, cuotaTotal: 1,  amount: 50_000.00  },
          { description: "CEBRA CABILDO",            cuotaActual: 2, cuotaTotal: 3,  amount: 32_826.66  },
          { description: "CABA#AS VILLEGAS",         cuotaActual: 1, cuotaTotal: 1,  amount: 174_400.00 },
          // Tarjeta 6256 – Daniel
          { description: "WWW.FRAVEGA.COM",          cuotaActual: 14, cuotaTotal: 18, amount: 116_666.61 },
          { description: "PERFUMERIAS ROUGE",        cuotaActual: 2, cuotaTotal: 3,  amount: 127_663.33 },
          { description: "LA NUEVE EQUIPAJES",       cuotaActual: 2, cuotaTotal: 3,  amount: 25_466.00  },
          // Tarjeta 7470 – Alejandra
          { description: "RAPPIPRO",                 cuotaActual: 1, cuotaTotal: 1,  amount: 6_490.00   },
          { description: "SMG CELLS",                cuotaActual: 1, cuotaTotal: 1,  amount: 16_749.33  },
          { description: "VITALCER",                 cuotaActual: 1, cuotaTotal: 3,  amount: 21_933.33  },
          // USD (TC ~1420)
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          { description: "Spotify",                  cuotaActual: 1, cuotaTotal: 1,  amount: 3_408.00,  amountUsd: 2.40  },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 9_921.20,  amountUsd: 6.99  },
          { description: "TIDAL",                    cuotaActual: 1, cuotaTotal: 1,  amount: 610.60,    amountUsd: 0.43  },
          { description: "NETFLIX.COM",              cuotaActual: 1, cuotaTotal: 1,  amount: 20_732.00, amountUsd: 14.60 },
          { description: "OPENAI *CHATGPT",          cuotaActual: 1, cuotaTotal: 1,  amount: 28_400.00, amountUsd: 20.00 },
        ],
        consumosTotal: 2_486_094.92, bank: "Santander", cardType: "Visa",
        tarjetas: ["7447 (Daniel)", "6256 (Daniel)", "7470 (Alejandra)", "7894 (Alejandra)"],
      }),
      createdAt: now,
    } as any,
    // Abril 2026 – REAL (PDF), débito mínimo el 4/5 (pago parcial – saldo restante $2.137.363,77)
    {
      id: "stmt_visa_st_abr26",
      debtId: visaStId,
      month: "2026-04",
      closingDate: "2026-04-23",
      dueDate: "2026-05-04",
      totalAmount: 2_389_273.77,
      minPayment: 251_910.00,
      paidAmount: 251_910.00,
      paymentStatus: "partial",
      parsedData: stmt({
        closingDate: "2026-04-23", dueDate: "2026-05-04",
        nextClosingDate: "2026-05-21", nextDueDate: "2026-06-01",
        totalAmount: 2_389_273.77, minPayment: 251_910.00, totalUsd: 128.67,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 83.70,
        cuotasAVencer: [
          { month: "2026-05", label: "Mayo/26",      amount: 334_485.35 },
          { month: "2026-06", label: "Junio/26",     amount: 225_092.37 },
          { month: "2026-07", label: "Julio/26",     amount: 201_759.21 },
          { month: "2026-08", label: "Agosto/26",    amount: 85_092.60  },
          { month: "2026-09", label: "Setiembre/26", amount: 48_640.11  },
        ],
        transactions: [
          // Tarjeta 7894 – Alejandra
          { description: "MERPAGO*ALPARAMIS",        cuotaActual: 6, cuotaTotal: 6,  amount: 7_066.66   },
          // Tarjeta 7447 – Daniel
          { description: "CEBRA CABILDO",            cuotaActual: 2, cuotaTotal: 3,  amount: 32_826.66  },
          { description: "CABA#AS VILLEGAS",         cuotaActual: 1, cuotaTotal: 1,  amount: 174_400.00 },
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          { description: "DLO*PEDIDOSYA LA BIRRA",   cuotaActual: 1, cuotaTotal: 1,  amount: 39_789.00  },
          { description: "DLO*PEDIDOSYA PROPINA",    cuotaActual: 1, cuotaTotal: 1,  amount: 750.00     },
          { description: "DISNEY PLUS",              cuotaActual: 1, cuotaTotal: 1,  amount: 18_399.00  },
          { description: "PERSONAL",                 cuotaActual: 1, cuotaTotal: 1,  amount: 259_669.33 },
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          { description: "Spotify",                  cuotaActual: 1, cuotaTotal: 1,  amount: 3_408.00,  amountUsd: 2.40  },
          { description: "DLO*PEDIDOSYA BIG PONS",   cuotaActual: 1, cuotaTotal: 1,  amount: 27_724.50  },
          { description: "DLO*PEDIDOSYA PROPINA",    cuotaActual: 1, cuotaTotal: 1,  amount: 750.00     },
          { description: "Crunchyroll LLC",          cuotaActual: 1, cuotaTotal: 1,  amount: 7_379.79   },
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          { description: "GOOGLE *YouTube",          cuotaActual: 1, cuotaTotal: 1,  amount: 312.40,    amountUsd: 0.22  },
          { description: "GOOGLE *YouTubeP",         cuotaActual: 1, cuotaTotal: 1,  amount: 3_507.40,  amountUsd: 2.47  },
          { description: "SUSC CLUB LA NAC",         cuotaActual: 1, cuotaTotal: 1,  amount: 29_072.00  },
          { description: "DLO*PASE ALUMNO SUPERPROF",cuotaActual: 1, cuotaTotal: 1,  amount: 8_999.00   },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 9_921.20,  amountUsd: 6.99  },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 705_000.00 },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 158_653.20 },
          { description: "GOOGLE *YouTube",          cuotaActual: 1, cuotaTotal: 1,  amount: 56.80,     amountUsd: 0.04  },
          { description: "TIDAL",                    cuotaActual: 1, cuotaTotal: 1,  amount: 610.60,    amountUsd: 0.43  },
          { description: "NETFLIX.COM",              cuotaActual: 1, cuotaTotal: 1,  amount: 20_732.00, amountUsd: 14.60 },
          { description: "GOOGLE *Crunchyr",         cuotaActual: 1, cuotaTotal: 1,  amount: 5_949.80,  amountUsd: 4.19  },
          { description: "SHELL",                    cuotaActual: 1, cuotaTotal: 1,  amount: 110_022.00 },
          { description: "OPENAI *CHATGPT",          cuotaActual: 1, cuotaTotal: 1,  amount: 28_400.00, amountUsd: 20.00 },
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          { description: "MERPAGO*RES",              cuotaActual: 1, cuotaTotal: 1,  amount: 38_751.02  },
          { description: "CAJA SEGUROS-ATM",         cuotaActual: 1, cuotaTotal: 1,  amount: 23_671.00  },
          { description: "Spotify",                  cuotaActual: 1, cuotaTotal: 1,  amount: 5_793.60,  amountUsd: 4.08  },
          { description: "DLO*PEDIDOSYA MCDONALD",   cuotaActual: 1, cuotaTotal: 1,  amount: 31_849.00  },
          { description: "DLO*PEDIDOSYA PROPINA",    cuotaActual: 1, cuotaTotal: 1,  amount: 750.00     },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 14_182.00, amountUsd: 9.99  },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 7_085.00,  amountUsd: 4.99  },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 4_671.80,  amountUsd: 3.29  },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 7_085.00,  amountUsd: 4.99  },
          { description: "GOOGLE *YouTube",          cuotaActual: 1, cuotaTotal: 1,  amount: 56.80,     amountUsd: 0.04  },
          { description: "MERPAGO*ASICS",            cuotaActual: 1, cuotaTotal: 6,  amount: 48_640.15  },
          { description: "MERPAGO*LUISIGNACIOQU",    cuotaActual: 1, cuotaTotal: 1,  amount: 67_000.00  },
          { description: "MERPAGO*DANIELBAKERY",     cuotaActual: 1, cuotaTotal: 1,  amount: 11_500.00  },
          { description: "LOBO CAFE",                cuotaActual: 1, cuotaTotal: 1,  amount: 50_000.00  },
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          // Tarjeta 7470 – Alejandra
          { description: "MERPAGO*PERFUMERIASPI",   cuotaActual: 2, cuotaTotal: 6,  amount: 17_785.83  },
          { description: "MIRO SOL-MIRO SOL",        cuotaActual: 2, cuotaTotal: 6,  amount: 18_666.66  },
          { description: "VITALCER",                 cuotaActual: 2, cuotaTotal: 3,  amount: 21_933.33  },
          { description: "RAPPIPRO",                 cuotaActual: 1, cuotaTotal: 1,  amount: 6_490.00   },
          { description: "SMG CELLS",                cuotaActual: 1, cuotaTotal: 1,  amount: 16_749.33  },
          // Tarjeta 6256 – Daniel
          { description: "WWW.FRAVEGA.COM",          cuotaActual: 15, cuotaTotal: 18, amount: 116_666.61 },
          { description: "MERPAGO*MEXX",             cuotaActual: 6, cuotaTotal: 6,  amount: 19_726.50  },
          { description: "OXFORD POLO CLUB",         cuotaActual: 5, cuotaTotal: 6,  amount: 37_966.66  },
          { description: "VANDERHOLL",               cuotaActual: 5, cuotaTotal: 6,  amount: 16_666.33  },
          { description: "NIKE ARCOS",               cuotaActual: 4, cuotaTotal: 6,  amount: 23_333.16  },
          { description: "LA NUEVE EQUIPAJES",       cuotaActual: 3, cuotaTotal: 3,  amount: 25_466.00  },
          { description: "PERFUMERIAS ROUGE",        cuotaActual: 3, cuotaTotal: 3,  amount: 127_663.33 },
          // Percepciones e impuestos por consumos en USD
          { description: "IIBB PERCEP-CABA 2%",     cuotaActual: 1, cuotaTotal: 1,  amount: 275.32     },
          { description: "IIBB PERCEP-CABA 2%",     cuotaActual: 1, cuotaTotal: 1,  amount: 883.57     },
          { description: "IIBB PERCEP-CABA 2%",     cuotaActual: 1, cuotaTotal: 1,  amount: 1_548.87   },
          { description: "IIBB PERCEP-CABA 2%",     cuotaActual: 1, cuotaTotal: 1,  amount: 275.32     },
          { description: "IVA RG 4240 21%",          cuotaActual: 1, cuotaTotal: 1,  amount: 2_890.90   },
          { description: "IVA RG 4240 21%",          cuotaActual: 1, cuotaTotal: 1,  amount: 9_277.52   },
          { description: "IVA RG 4240 21%",          cuotaActual: 1, cuotaTotal: 1,  amount: 16_263.15  },
          { description: "IVA RG 4240 21%",          cuotaActual: 1, cuotaTotal: 1,  amount: 2_890.90   },
          { description: "DB.RG 5617 30%",           cuotaActual: 1, cuotaTotal: 1,  amount: 53_192.17  },
        ],
        consumosTotal: 2_301_775.39, bank: "Santander", cardType: "Visa",
        tarjetas: ["7447 (Daniel)", "6256 (Daniel)", "7470 (Alejandra)", "7894 (Alejandra)"],
        payments: [
          { date: "2026-04-06", description: "SU PAGO EN PESOS", amount: 2_596_656.12, tcRate: 1420, usdAmount: 77.86 },
        ],
        debitInstruction: "DEBITAREMOS DE SU C.C.00000000586414 LA SUMA DE $ 2.389.273,77 + U$S 128,67",
      }),
      createdAt: now,
    } as any,
    // Mayo 2026 – emulado, período abierto (cierra 21/5; saldo anterior $2.137.363 pendiente)
    {
      id: "stmt_visa_st_may26",
      debtId: visaStId,
      month: "2026-05",
      closingDate: "2026-05-21",
      dueDate: "2026-06-01",
      totalAmount: 1_134_485.00,
      minPayment: 113_449.00,
      paidAmount: 0,
      paymentStatus: "pending",
      parsedData: stmt({
        closingDate: "2026-05-21", dueDate: "2026-06-01",
        nextClosingDate: "2026-06-23", nextDueDate: "2026-07-06",
        totalAmount: 1_134_485.00, minPayment: 113_449.00, totalUsd: 62.00,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 83.70,
        cuotasAVencer: [
          { month: "2026-06", label: "Junio/26",     amount: 225_092.37 },
          { month: "2026-07", label: "Julio/26",     amount: 201_759.21 },
          { month: "2026-08", label: "Agosto/26",    amount: 85_092.60  },
          { month: "2026-09", label: "Setiembre/26", amount: 48_640.11  },
        ],
        transactions: [
          // Cuotas en curso
          { description: "MERPAGO*ASICS",            cuotaActual: 2, cuotaTotal: 6,  amount: 48_640.15  },
          { description: "OXFORD POLO CLUB",         cuotaActual: 6, cuotaTotal: 6,  amount: 37_966.66  },
          { description: "VANDERHOLL",               cuotaActual: 6, cuotaTotal: 6,  amount: 16_666.33  },
          { description: "NIKE ARCOS",               cuotaActual: 5, cuotaTotal: 6,  amount: 23_333.16  },
          { description: "WWW.FRAVEGA.COM",          cuotaActual: 16, cuotaTotal: 18, amount: 116_666.61 },
          { description: "MERPAGO*PERFUMERIASPI",   cuotaActual: 3, cuotaTotal: 6,  amount: 17_785.83  },
          { description: "MIRO SOL-MIRO SOL",        cuotaActual: 3, cuotaTotal: 6,  amount: 18_666.66  },
          // Consumos mayo 1-18
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 705_000.00 },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 158_653.20 },
          { description: "SHELL",                    cuotaActual: 1, cuotaTotal: 1,  amount: 112_800.00 },
          { description: "PERSONAL",                 cuotaActual: 1, cuotaTotal: 1,  amount: 259_669.33 },
          { description: "DISNEY PLUS",              cuotaActual: 1, cuotaTotal: 1,  amount: 18_399.00  },
          { description: "SUSC CLUB LA NAC",         cuotaActual: 1, cuotaTotal: 1,  amount: 29_072.00  },
          { description: "DLO*PEDIDOSYA",            cuotaActual: 1, cuotaTotal: 1,  amount: 42_500.00  },
          { description: "NETFLIX.COM",              cuotaActual: 1, cuotaTotal: 1,  amount: 20_732.00, amountUsd: 14.60 },
          { description: "OPENAI *CHATGPT",          cuotaActual: 1, cuotaTotal: 1,  amount: 28_400.00, amountUsd: 20.00 },
          { description: "RAPPIPRO",                 cuotaActual: 1, cuotaTotal: 1,  amount: 6_490.00   },
          { description: "CAJA SEGUROS-ATM",         cuotaActual: 1, cuotaTotal: 1,  amount: 23_671.00  },
          { description: "GOOGLE *Recover",          cuotaActual: 1, cuotaTotal: 1,  amount: 14_188.00, amountUsd: 9.99  },
          { description: "MERPAGO*RES",              cuotaActual: 1, cuotaTotal: 1,  amount: 45_600.00  },
          { description: "APPLE.COM/BILL",           cuotaActual: 1, cuotaTotal: 1,  amount: 27_944.00, amountUsd: 19.68 },
        ],
        consumosTotal: 1_134_485.00, bank: "Santander", cardType: "Visa",
        tarjetas: ["7447 (Daniel)", "6256 (Daniel)", "7470 (Alejandra)", "7894 (Alejandra)"],
      }),
      createdAt: now,
    } as any,
  ]);

  // ── Resúmenes: Visa Galicia Classic (Alejandra) ───────────────────────────
  await db.insert(creditCardStatements).values([
    // Marzo 2026 – emulado, pagado tarde (parcial $159,02 el 1/4, resto $1.057.651,54 el 6/4 → punitorios en abril)
    {
      id: "stmt_gal_mar26",
      debtId: visaGalId,
      month: "2026-03",
      closingDate: "2026-03-19",
      dueDate: "2026-04-01",
      totalAmount: 1_057_810.56,
      minPayment: 122_920.00,
      paidAmount: 1_057_810.56,
      paymentStatus: "paid",
      parsedData: stmt({
        closingDate: "2026-03-19", dueDate: "2026-04-01",
        nextClosingDate: "2026-04-23", nextDueDate: "2026-05-04",
        totalAmount: 1_057_810.56, minPayment: 122_920.00, totalUsd: 0,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 86.51,
        cuotasAVencer: [
          { month: "2026-04", label: "Abril/26",  amount: 568_879.22 },
          { month: "2026-05", label: "Mayo/26",   amount: 263_964.32 },
          { month: "2026-06", label: "Junio/26",  amount: 57_887.00  },
        ],
        transactions: [
          { description: "COTO SUCURSAL 170",        cuotaActual: 1, cuotaTotal: 1,  amount: 178_000.00 },
          { description: "FARMALAND",                cuotaActual: 1, cuotaTotal: 1,  amount: 98_000.00  },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 129_438.00 },
          { description: "MERPAGO*CARREFOUR",        cuotaActual: 1, cuotaTotal: 1,  amount: 92_000.00  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 1, cuotaTotal: 1,  amount: 72_000.00  },
          { description: "JUVENILIA BELGRANO",       cuotaActual: 1, cuotaTotal: 1,  amount: 68_000.00  },
          { description: "SBUX CABILDO",             cuotaActual: 1, cuotaTotal: 1,  amount: 51_600.00  },
          { description: "184-DEXTER SG CAB Y",      cuotaActual: 2, cuotaTotal: 3,  amount: 36_861.66  },
          { description: "ADIDAS CABILDO",           cuotaActual: 1, cuotaTotal: 3,  amount: 36_666.33  },
          { description: "MERPAGO*DEFINIT",          cuotaActual: 0, cuotaTotal: 3,  amount: 123_516.98 },
          { description: "RAPPI PRO",                cuotaActual: 1, cuotaTotal: 1,  amount: 6_490.00   },
          { description: "RAPPI",                    cuotaActual: 1, cuotaTotal: 1,  amount: 18_500.00  },
          { description: "AFRODITA",                 cuotaActual: 1, cuotaTotal: 1,  amount: 15_000.00  },
          { description: "CEBRA-CEBRA JOSE HER",     cuotaActual: 2, cuotaTotal: 3,  amount: 14_993.33  },
          { description: "LA NUEVE EQUIPAJES",       cuotaActual: 1, cuotaTotal: 3,  amount: 16_666.33  },
          { description: "SOLUCI4000",               cuotaActual: 1, cuotaTotal: 1,  amount: 14_800.00  },
          { description: "MERPAGO*RES",              cuotaActual: 1, cuotaTotal: 1,  amount: 28_000.00  },
          { description: "RECAIS SRL",               cuotaActual: 3, cuotaTotal: 6,  amount: 30_666.66  },
          { description: "ENTRADAUNO 4697",          cuotaActual: 5, cuotaTotal: 6,  amount: 67_200.00  },
          { description: "MERPAGO*OFERTASENBAZAR",   cuotaActual: 4, cuotaTotal: 6,  amount: 43_574.16  },
          { description: "PINEDA DENTAL STUDIO",     cuotaActual: 4, cuotaTotal: 6,  amount: 90_000.00  },
          { description: "CEBRA-CEBRA DISTRITO",     cuotaActual: 4, cuotaTotal: 6,  amount: 15_930.00  },
        ],
        consumosTotal: 1_057_810.56, bank: "Galicia", cardType: "Visa",
      }),
      createdAt: now,
    } as any,
    // Abril 2026 – REAL (PDF), débito automático completo el 4/5 (incluye punitorios por pago tardío de marzo)
    {
      id: "stmt_gal_abr26",
      debtId: visaGalId,
      month: "2026-04",
      closingDate: "2026-04-23",
      dueDate: "2026-05-04",
      totalAmount: 1_881_396.66,
      minPayment: 171_030.00,
      paidAmount: 1_881_396.66,
      paymentStatus: "paid",
      parsedData: stmt({
        closingDate: "2026-04-23", dueDate: "2026-05-04",
        nextClosingDate: "2026-05-21", nextDueDate: "2026-06-01",
        totalAmount: 1_881_396.66, minPayment: 171_030.00, totalUsd: 0,
        interestAmount: 12_462.04, punitoryAmount: 116_697.87, ivaAmount: 13_844.99,
        tnaRate: 86.51,
        cuotasAVencer: [
          { month: "2026-05", label: "Mayo/26",  amount: 568_879.22 },
          { month: "2026-06", label: "Junio/26", amount: 263_964.32 },
          { month: "2026-07", label: "Julio/26", amount: 57_887.00  },
        ],
        transactions: [
          { description: "ENTRADAUNO 4697",          cuotaActual: 6, cuotaTotal: 6,  amount: 67_200.00  },
          { description: "MERPAGO*OFERTASENBAZAR",   cuotaActual: 5, cuotaTotal: 6,  amount: 43_574.16  },
          { description: "CEBRA-CEBRA DISTRITO",     cuotaActual: 5, cuotaTotal: 6,  amount: 15_930.00  },
          { description: "RECAIS SRL",               cuotaActual: 4, cuotaTotal: 6,  amount: 30_666.66  },
          { description: "PINEDA DENTAL STUDIO",     cuotaActual: 5, cuotaTotal: 6,  amount: 90_000.00  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 3, cuotaTotal: 3,  amount: 8_132.70   },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 3, cuotaTotal: 3,  amount: 11_294.40  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 3, cuotaTotal: 3,  amount: 11_782.50  },
          { description: "184-DEXTER SG CAB Y",      cuotaActual: 3, cuotaTotal: 6,  amount: 57_887.00  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 3, cuotaTotal: 3,  amount: 31_780.00  },
          { description: "JUVENILIA BELGRANO",       cuotaActual: 3, cuotaTotal: 3,  amount: 72_793.00  },
          { description: "CEBRA-CEBRA JOSE HER",     cuotaActual: 3, cuotaTotal: 3,  amount: 14_993.33  },
          { description: "184-DEXTER SG CAB Y",      cuotaActual: 3, cuotaTotal: 3,  amount: 36_861.66  },
          { description: "LA NUEVE EQUIPAJES",       cuotaActual: 2, cuotaTotal: 3,  amount: 16_666.33  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 2, cuotaTotal: 3,  amount: 29_315.55  },
          { description: "ADIDAS CABILDO",           cuotaActual: 2, cuotaTotal: 3,  amount: 36_666.33  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 2, cuotaTotal: 3,  amount: 42_095.87  },
          { description: "MERPAGO*RES",              cuotaActual: 1, cuotaTotal: 1,  amount: 28_476.90  },
          { description: "Carrefour Belgrano",       cuotaActual: 1, cuotaTotal: 1,  amount: 84_700.73  },
          { description: "SBUX CABILDO",             cuotaActual: 1, cuotaTotal: 1,  amount: 51_600.00  },
          { description: "AFRODITA",                 cuotaActual: 1, cuotaTotal: 1,  amount: 15_000.00  },
          { description: "MERPAGO*SCARRIBE",         cuotaActual: 1, cuotaTotal: 1,  amount: 92_000.00  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 1, cuotaTotal: 3,  amount: 30_740.45  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 1, cuotaTotal: 3,  amount: 30_675.35  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 1, cuotaTotal: 3,  amount: 13_977.88  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 1, cuotaTotal: 3,  amount: 7_166.68   },
          { description: "MERPAGO*PANVENEZOLANA",    cuotaActual: 1, cuotaTotal: 1,  amount: 21_000.00  },
          { description: "MERPAGO*CHOCORISIMO",      cuotaActual: 1, cuotaTotal: 1,  amount: 21_000.00  },
          { description: "MERPAGO*CARREFOUR",        cuotaActual: 1, cuotaTotal: 1,  amount: 103_403.06 },
          { description: "RAPPI PRO",                cuotaActual: 1, cuotaTotal: 1,  amount: 6_490.00   },
          { description: "COTO SUCURSAL 170",        cuotaActual: 1, cuotaTotal: 1,  amount: 122_729.98 },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 129_438.00 },
          { description: "SOLUCI4000",               cuotaActual: 1, cuotaTotal: 1,  amount: 14_800.00  },
          { description: "MERPAGO*DEFINIT",          cuotaActual: 1, cuotaTotal: 3,  amount: 123_516.98 },
          { description: "MERPAGO*CARREFOUR",        cuotaActual: 1, cuotaTotal: 1,  amount: 33_782.62  },
          { description: "PROPINA*RAPPI",            cuotaActual: 1, cuotaTotal: 1,  amount: 2_260.00   },
          { description: "RAPPI",                    cuotaActual: 1, cuotaTotal: 1,  amount: 19_911.00  },
          { description: "FARMALAND",                cuotaActual: 1, cuotaTotal: 1,  amount: 108_354.44 },
          { description: "COTO SUCURSAL 170",        cuotaActual: 1, cuotaTotal: 1,  amount: 185_980.66 },
          // Intereses y punitorios por pago tardío del resumen de marzo
          { description: "INTERESES",               cuotaActual: 1, cuotaTotal: 1,  amount: 12_462.04  },
          { description: "PUNITORIOS",              cuotaActual: 1, cuotaTotal: 1,  amount: 116_697.87 },
          { description: "IVA S/INTERESES Y PUNIT", cuotaActual: 1, cuotaTotal: 1,  amount: 13_844.99  },
        ],
        consumosTotal: 1_864_644.22, bank: "Galicia", cardType: "Visa",
        payments: [
          { date: "2026-04-01", description: "SU PAGO EN PESOS", amount: 159.02 },
          { date: "2026-04-06", description: "SU PAGO EN PESOS", amount: 1_057_651.54 },
        ],
        debitInstruction: "DEBITAREMOS DE SU C.A.00405321420087 LA SUMA DE $ 1.881.396,66",
      }),
      createdAt: now,
    } as any,
    // Mayo 2026 – emulado, período abierto (cierra 21/5)
    {
      id: "stmt_gal_may26",
      debtId: visaGalId,
      month: "2026-05",
      closingDate: "2026-05-21",
      dueDate: "2026-06-01",
      totalAmount: 1_148_879.00,
      minPayment: 114_888.00,
      paidAmount: 0,
      paymentStatus: "pending",
      parsedData: stmt({
        closingDate: "2026-05-21", dueDate: "2026-06-01",
        nextClosingDate: "2026-06-23", nextDueDate: "2026-07-01",
        totalAmount: 1_148_879.00, minPayment: 114_888.00, totalUsd: 0,
        interestAmount: 0, punitoryAmount: 0, ivaAmount: 0, tnaRate: 86.51,
        cuotasAVencer: [
          { month: "2026-06", label: "Junio/26", amount: 263_964.32 },
          { month: "2026-07", label: "Julio/26", amount: 57_887.00  },
        ],
        transactions: [
          // Cuotas en curso de compras anteriores
          { description: "MERPAGO*OFERTASENBAZAR",   cuotaActual: 6, cuotaTotal: 6,  amount: 43_574.16  },
          { description: "CEBRA-CEBRA DISTRITO",     cuotaActual: 6, cuotaTotal: 6,  amount: 15_930.00  },
          { description: "RECAIS SRL",               cuotaActual: 5, cuotaTotal: 6,  amount: 30_666.66  },
          { description: "PINEDA DENTAL STUDIO",     cuotaActual: 6, cuotaTotal: 6,  amount: 90_000.00  },
          { description: "184-DEXTER SG CAB Y",      cuotaActual: 4, cuotaTotal: 6,  amount: 57_887.00  },
          { description: "LA NUEVE EQUIPAJES",       cuotaActual: 3, cuotaTotal: 3,  amount: 16_666.33  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 2, cuotaTotal: 3,  amount: 30_740.45  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 2, cuotaTotal: 3,  amount: 30_675.35  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 2, cuotaTotal: 3,  amount: 13_977.88  },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 2, cuotaTotal: 3,  amount: 7_166.68   },
          { description: "MERPAGO*DEFINIT",          cuotaActual: 2, cuotaTotal: 3,  amount: 123_516.98 },
          { description: "ADIDAS CABILDO",           cuotaActual: 3, cuotaTotal: 3,  amount: 36_666.33  },
          // Consumos nuevos mayo 1-18
          { description: "COTO SUCURSAL 170",        cuotaActual: 1, cuotaTotal: 1,  amount: 195_000.00 },
          { description: "SMGLIFE SEGURO",           cuotaActual: 1, cuotaTotal: 1,  amount: 129_438.00 },
          { description: "FARMACITY-LIBERTADOR",     cuotaActual: 1, cuotaTotal: 1,  amount: 42_800.00  },
          { description: "RAPPI",                    cuotaActual: 1, cuotaTotal: 1,  amount: 24_500.00  },
          { description: "RAPPI PRO",                cuotaActual: 1, cuotaTotal: 1,  amount: 6_490.00   },
          { description: "MERPAGO*CARREFOUR",        cuotaActual: 1, cuotaTotal: 1,  amount: 88_000.00  },
          { description: "SBUX CABILDO",             cuotaActual: 1, cuotaTotal: 1,  amount: 51_600.00  },
          { description: "JUVENILIA BELGRANO",       cuotaActual: 1, cuotaTotal: 1,  amount: 65_200.00  },
          { description: "PROPINA*RAPPI",            cuotaActual: 1, cuotaTotal: 1,  amount: 2_840.17   },
        ],
        consumosTotal: 1_148_879.00, bank: "Galicia", cardType: "Visa",
      }),
      createdAt: now,
    } as any,
  ]);
}
