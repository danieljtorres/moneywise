# Especificación inicial — App móvil de finanzas personal local-first

## Objetivo

Crear una app móvil privada, instalada localmente en el teléfono, para registrar ingresos, gastos, transferencias, cambios de divisa y ajustes de saldo. La app debe permitir controlar saldos estimados por cuenta sin tener que revisar manualmente cada banco o billetera, y generar un reporte mensual exportable en Markdown/JSON para analizarlo luego con ChatGPT.

La app no busca ser un sistema contable empresarial. Busca resolver un problema personal: entender de dónde entra el dinero, por qué cuentas pasa, a qué tasa se cambia, en qué se gasta y cuánto queda realmente disponible o ahorrado al final del mes.

---

## Principio central

La entidad principal no es el gasto. La entidad principal es el movimiento financiero.

```txt
Cuenta origen → Movimiento → Cuenta destino / Categoría
```

Cada movimiento debe afectar saldos. Si entra dinero, suma a una cuenta. Si hay gasto, resta de una cuenta. Si hay transferencia, mueve saldo entre cuentas. Si hay cambio de divisa, resta una moneda y suma otra usando la tasa real usada. Si hay una diferencia porque se olvidó registrar algo, se corrige con un ajuste de saldo trazable.

---

## Stack recomendado

Para una primera versión cómoda en Android y fácil de instalar desde la PC:

```txt
Expo + React Native
TypeScript
SQLite local
Drizzle ORM o SQLite directo
Exportación a Markdown y JSON
Backup manual de base de datos
```

Expo permite instalar la app en el teléfono sin publicarla en Play Store. SQLite local es mejor opción que depender de un backend porque la app será privada y de uso personal.

---

## Componentes principales

### 1. Cuentas

Una cuenta representa un lugar donde existe dinero o deuda.

Ejemplos:

```txt
Deel USD
Wise USD
Efectivo USD
Efectivo ARS
Banco Santander ARS
Visa Santander
Amex Santander
Cuenta Alejandra ARS
Broker / Inversiones
```

Cada cuenta tiene moneda, dueño y tipo.

```ts
type Account = {
  id: string;
  name: string;
  owner: "Daniel" | "Alejandra" | "Shared";
  currency: "USD" | "ARS";
  type: "bank" | "cash" | "wallet" | "card" | "broker" | "other";
  initialBalance: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
```

La app debe permitir ver saldos estimados por cuenta sin abrir cada banco.

---

### 2. Ingresos

Un ingreso siempre debe caer en una cuenta destino.

Ejemplo:

```txt
Ingreso: Trabajo banco RD
Monto: 4.800 USD
Cuenta destino: Deel USD
Fecha: 2026-05-16
```

Luego, si ese dinero se mueve a Wise, se registra como transferencia.

```txt
Transferencia: Deel USD → Wise USD
Monto: 4.500 USD
Fecha: 2026-05-17
```

Esto permite reconstruir el flujo real del dinero.

---

### 3. Gastos

Un gasto siempre sale de una cuenta origen y se asocia a una categoría.

Ejemplo:

```txt
Gasto: 20.000 ARS
Cuenta: Efectivo ARS
Categoría: Deportes > Pádel
Fecha: hoy
Nota: 1 hora de pádel con Joal
```

Si no se indica fecha, la app debe usar la fecha actual por defecto.

---

### 4. Cambios de divisa

Un cambio de divisa mueve dinero entre cuentas de monedas distintas y guarda la tasa real usada.

Ejemplo:

```txt
Origen: Wise USD
Monto origen: 500 USD
Destino: Efectivo ARS
Monto recibido: 700.000 ARS
Tasa usada: 1.400 ARS/USD
Fecha: hoy
Nota: Cambio con amigo / cueva / MEP
```

La app debe calcular la tasa automáticamente si el usuario carga monto origen y monto recibido, pero también debe permitir editarla manualmente.

Este feature es central porque Daniel necesita saber cuántos pesos obtuvo por cada cambio y a qué tasa promedio está convirtiendo sus dólares.

---

### 5. Transferencias

Una transferencia mueve dinero entre cuentas de la misma moneda.

Ejemplo:

```txt
Deel USD → Wise USD
Monto: 4.500 USD
```

Otro ejemplo:

```txt
Banco ARS → Efectivo ARS
Monto: 100.000 ARS
```

No debe contarse como gasto ni como ingreso. Solo cambia dónde está el dinero.

---

### 6. Ajustes de saldo

Cuando el saldo real de una cuenta no coincide con el saldo calculado por la app, no se debe editar silenciosamente el total. Se debe crear un ajuste de saldo.

Ejemplo:

```txt
Cuenta: Efectivo ARS
Saldo calculado: 180.000 ARS
Saldo real: 150.000 ARS
Diferencia: -30.000 ARS
Motivo: Gasto no registrado
Fecha: hoy
```

Esto mantiene trazabilidad. El reporte mensual debe mostrar los ajustes para entender cuánto dinero quedó sin explicar.

---

### 7. Categorías y subcategorías

Las categorías deben ser dinámicas. El usuario puede crear, editar, archivar y relacionar categorías con subcategorías.

No hace falta una tabla separada de subcategorías. Una sola tabla `categories` con `parentId` permite crear jerarquías.

```ts
type Category = {
  id: string;
  name: string;
  type: "income" | "expense";
  parentId?: string;
  icon?: string;
  color?: string;
  isFixed?: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};
```

Ejemplo:

```txt
Deportes
  ├── Pádel
  ├── Tenis
  └── Gimnasio

Comida
  ├── Mercado
  ├── Rappi
  └── Restaurantes

Vivienda
  ├── Alquiler
  ├── Expensas
  └── Luz
```

Una transacción se asocia normalmente a la categoría más específica. Si el gasto es pádel, se guarda `categoryId = Pádel`, y el reporte puede agruparlo bajo Deportes.

---

### 8. Notas y tags

Cada movimiento debe permitir una observación libre.

Ejemplo:

```txt
Nota: 1 hora de pádel con Joal en Belgrano
```

También puede tener tags opcionales para análisis flexibles.

```txt
Tags: torneo, vacaciones, Venezuela
```

Las categorías representan estructura financiera estable. Las tags representan contexto temporal o situacional.

---

## Modelo de datos inicial

```ts
type TransactionType =
  | "income"
  | "expense"
  | "transfer"
  | "exchange"
  | "balance_adjustment";

type Transaction = {
  id: string;
  type: TransactionType;
  date: string;

  fromAccountId?: string;
  toAccountId?: string;

  amountFrom?: number;
  amountTo?: number;

  currencyFrom?: "USD" | "ARS";
  currencyTo?: "USD" | "ARS";

  exchangeRate?: number;

  categoryId?: string;
  sourceId?: string;

  note?: string;
  tags?: string[];

  createdAt: string;
  updatedAt: string;
};
```

La tabla `transactions` es la tabla principal. Todo saldo se calcula desde el historial de movimientos más el saldo inicial de cada cuenta.

---

## Esquema SQLite inicial

```sql
CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  owner TEXT NOT NULL,
  currency TEXT NOT NULL,
  type TEXT NOT NULL,
  initial_balance REAL NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  parent_id TEXT,
  icon TEXT,
  color TEXT,
  is_fixed INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES categories(id)
);

CREATE TABLE income_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  owner TEXT NOT NULL,
  default_currency TEXT NOT NULL,
  default_account_id TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (default_account_id) REFERENCES accounts(id)
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  date TEXT NOT NULL,

  from_account_id TEXT,
  to_account_id TEXT,

  amount_from REAL,
  amount_to REAL,

  currency_from TEXT,
  currency_to TEXT,

  exchange_rate REAL,

  category_id TEXT,
  source_id TEXT,

  note TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,

  FOREIGN KEY (from_account_id) REFERENCES accounts(id),
  FOREIGN KEY (to_account_id) REFERENCES accounts(id),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (source_id) REFERENCES income_sources(id)
);

CREATE TABLE transaction_tags (
  transaction_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (transaction_id, tag),
  FOREIGN KEY (transaction_id) REFERENCES transactions(id)
);
```

---

## Cálculo de saldos

El saldo actual de una cuenta se calcula así:

```txt
Saldo actual =
  saldo inicial
  + movimientos hacia la cuenta
  - movimientos desde la cuenta
  + ajustes de saldo
```

Reglas:

```txt
Ingreso: suma amountTo a toAccount.
Gasto: resta amountFrom de fromAccount.
Transferencia: resta amountFrom de fromAccount y suma amountTo a toAccount.
Cambio de divisa: resta amountFrom de fromAccount y suma amountTo a toAccount.
Ajuste: suma o resta la diferencia en la cuenta indicada.
```

Para `balance_adjustment`, se puede guardar la diferencia como `amountTo`, positiva o negativa, asociada a `toAccountId`.

---

## Pantallas principales

### Dashboard

Debe mostrar una foto rápida del mes.

```txt
Saldos por cuenta
Total disponible en ARS
Total disponible en USD
Gasto del mes
Gasto variable del mes
Ingresos del mes
Ahorro estimado
Cambios de divisa realizados
```

También debe tener accesos rápidos:

```txt
+ Gasto
+ Ingreso
+ Cambio
+ Transferencia
+ Ajuste
```

---

### Pantalla de cuentas

Debe permitir crear y editar cuentas, ver saldo calculado, ver movimientos asociados y registrar un ajuste si el saldo real no coincide.

Ejemplo de cuenta:

```txt
Efectivo ARS
Saldo calculado: 150.000 ARS
Últimos movimientos:
- Pádel: -20.000 ARS
- Cambio USD → ARS: +700.000 ARS
- Mercado: -85.000 ARS
```

---

### Pantalla de nuevo gasto

Campos mínimos:

```txt
Monto
Moneda
Cuenta origen
Categoría
Fecha
Nota
Tags
```

La fecha debe defaultar a hoy. La cuenta y categoría pueden recordar la última selección usada.

---

### Pantalla de nuevo ingreso

Campos mínimos:

```txt
Fuente de ingreso
Monto
Moneda
Cuenta destino
Fecha
Nota
```

Ejemplo:

```txt
Fuente: Banco RD
Monto: 4.800 USD
Cuenta destino: Deel USD
Fecha: 2026-05-16
```

---

### Pantalla de cambio de divisa

Campos mínimos:

```txt
Cuenta origen
Monto origen
Cuenta destino
Monto recibido
Tasa usada
Fecha
Nota
```

La tasa se calcula automáticamente:

```txt
Tasa = monto recibido / monto origen
```

Ejemplo:

```txt
500 USD → 700.000 ARS
Tasa: 1.400
```

---

### Pantalla de reportes

Debe permitir seleccionar mes y exportar:

```txt
Reporte Markdown
Reporte JSON
Opcional: Excel/CSV
```

El Markdown está pensado para leerlo en ChatGPT. El JSON está pensado para análisis automático futuro.

---

## Reporte mensual esperado

```md
# Reporte financiero - Mayo 2026

## Saldos iniciales

| Cuenta | Moneda | Saldo |
|---|---:|---:|
| Wise USD | USD | 4.000 |
| Efectivo ARS | ARS | 200.000 |

## Ingresos

| Fuente | Cuenta destino | Moneda | Monto |
|---|---|---:|---:|
| Banco RD | Deel USD | USD | 4.800 |
| Trabajo 2 | Wise USD | USD | 1.700 |
| Alejandra sueldo | Banco ARS Alejandra | ARS | 1.899.000 |

## Cambios de divisa

| Fecha | Origen | Destino | Monto origen | Monto recibido | Tasa |
|---|---|---|---:|---:|---:|
| 2026-05-16 | Wise USD | Efectivo ARS | 500 USD | 700.000 ARS | 1.400 |

## Gastos por categoría

| Categoría | Subcategoría | Moneda | Total |
|---|---|---:|---:|
| Deportes | Pádel | ARS | 80.000 |
| Comida | Mercado | ARS | 450.000 |
| Vivienda | Alquiler | ARS | 1.642.000 |

## Ajustes de saldo

| Fecha | Cuenta | Diferencia | Motivo |
|---|---|---:|---|
| 2026-05-20 | Efectivo ARS | -30.000 ARS | Gasto no registrado |

## Saldos finales estimados

| Cuenta | Moneda | Saldo |
|---|---:|---:|
| Deel USD | USD | 300 |
| Wise USD | USD | 4.000 |
| Efectivo ARS | ARS | 150.000 |

## Resumen

- Total ingresos USD: ...
- Total ingresos ARS: ...
- Total gastos ARS: ...
- Total gastos variables: ...
- Total gastos fijos: ...
- Tasa promedio de cambios USD→ARS: ...
- Ahorro estimado del mes: ...

## Observaciones

Espacio generado para que ChatGPT analice patrones, alertas y oportunidades de ahorro.
```

---

## Flujos principales con ejemplos

### Flujo 1: Registrar ingreso

Daniel cobra 4.800 USD en Deel.

```txt
1. Abre la app.
2. Toca + Ingreso.
3. Selecciona fuente: Banco RD.
4. Ingresa monto: 4.800 USD.
5. Selecciona cuenta destino: Deel USD.
6. Guarda.
```

Resultado:

```txt
Deel USD aumenta en 4.800 USD.
El reporte mensual registra el ingreso por fuente y cuenta destino.
```

---

### Flujo 2: Transferir dinero entre cuentas

Daniel mueve 4.500 USD de Deel a Wise.

```txt
Transferencia
Origen: Deel USD
Destino: Wise USD
Monto: 4.500 USD
```

Resultado:

```txt
Deel USD baja 4.500 USD.
Wise USD sube 4.500 USD.
No se cuenta como gasto ni ingreso.
```

---

### Flujo 3: Cambiar dólares a pesos

Daniel cambia 500 USD desde Wise y recibe 700.000 ARS en efectivo.

```txt
Cambio de divisa
Origen: Wise USD
Monto origen: 500 USD
Destino: Efectivo ARS
Monto recibido: 700.000 ARS
Tasa: 1.400
```

Resultado:

```txt
Wise USD baja 500 USD.
Efectivo ARS sube 700.000 ARS.
El reporte guarda la tasa usada.
```

---

### Flujo 4: Registrar gasto en efectivo

Daniel paga una hora de pádel con efectivo.

```txt
Gasto
Cuenta: Efectivo ARS
Monto: 20.000 ARS
Categoría: Deportes > Pádel
Fecha: hoy
Nota: 1 hora de pádel
```

Resultado:

```txt
Efectivo ARS baja 20.000 ARS.
El gasto aparece agrupado en Deportes y Pádel.
```

---

### Flujo 5: Ajustar saldo por diferencia

La app dice que Daniel tiene 180.000 ARS en efectivo, pero al contar tiene 150.000 ARS.

```txt
Ajuste de saldo
Cuenta: Efectivo ARS
Saldo calculado: 180.000
Saldo real: 150.000
Diferencia: -30.000
Motivo: Gasto no registrado
```

Resultado:

```txt
Efectivo ARS baja 30.000 ARS.
El reporte muestra un ajuste de saldo.
```

---

## Features de la versión 1

1. Crear, editar y archivar cuentas.
2. Crear, editar y archivar categorías jerárquicas.
3. Registrar ingresos con cuenta destino.
4. Registrar gastos con cuenta origen, categoría, nota y tags.
5. Registrar transferencias entre cuentas.
6. Registrar cambios de divisa con tasa usada.
7. Registrar ajustes de saldo.
8. Ver saldos estimados por cuenta.
9. Ver resumen mensual.
10. Exportar reporte mensual en Markdown y JSON.
11. Backup manual de la base local.

---

## Features futuras

1. Importar resúmenes de tarjeta desde PDF o CSV.
2. Detección automática de categorías según comercio o nota.
3. Presupuestos mensuales por categoría.
4. Comparación mes contra mes.
5. Proyección de cierre mensual.
6. Alertas de gasto variable alto.
7. Conversión automática a USD equivalente usando tasa elegida.
8. Reportes de tasa promedio de cambios.
9. Soporte para cuotas de tarjeta.
10. Dashboard de patrimonio: efectivo, bancos, broker, deudas y tarjetas.

---

## Prompt para Copilot / Codex en VSCode

Usa este prompt para iniciar el plan del proyecto:

```txt
Quiero crear una app móvil personal de finanzas local-first usando Expo + React Native + TypeScript + SQLite.

La app será privada y solo la usaré yo. No quiero backend en la primera versión. La instalaré localmente en mi teléfono desde mi PC.

Objetivo del producto:
Crear una app para registrar ingresos, gastos, transferencias, cambios de divisa y ajustes de saldo. La app debe calcular saldos estimados por cuenta y generar un reporte mensual exportable en Markdown y JSON para analizarlo luego con ChatGPT.

Modelo conceptual:
- La entidad principal es Transaction.
- Account representa dónde está el dinero: Wise USD, Deel USD, Banco ARS, Efectivo ARS, Efectivo USD, tarjetas, broker, etc.
- Income suma a una cuenta destino.
- Expense resta de una cuenta origen y se asocia a una categoría.
- Transfer mueve dinero entre cuentas de la misma moneda.
- Exchange mueve dinero entre cuentas de monedas distintas y guarda la tasa usada.
- BalanceAdjustment corrige diferencias de saldo sin editar silenciosamente el total.
- Category debe soportar jerarquía mediante parentId.
- Cada transaction debe permitir note y tags.

Stack requerido:
- Expo + React Native
- TypeScript
- SQLite local
- Preferiblemente Drizzle ORM si encaja bien con Expo; si no, usar SQLite directo con una capa de repository.
- Arquitectura limpia y simple.

Necesito que primero hagas un plan técnico antes de implementar. No escribas código todavía.

El plan debe incluir:
1. Estructura de carpetas recomendada.
2. Modelo de datos TypeScript.
3. Esquema SQLite.
4. Servicios/repositories necesarios.
5. Pantallas principales.
6. Flujo de cálculo de saldos.
7. Estrategia de exportación Markdown/JSON.
8. Roadmap de implementación por fases.
9. Riesgos técnicos o decisiones importantes.

Criterios importantes:
- El saldo de las cuentas debe calcularse desde transactions + initialBalance.
- No quiero editar saldos directamente; si hay discrepancia, se crea un balance_adjustment.
- Los cambios de divisa deben guardar monto origen, monto destino y tasa usada.
- Las categorías deben ser editables y jerárquicas.
- La app debe poder usarse rápido desde el teléfono para cargar gastos en efectivo.
- La fecha de un gasto debe defaultar a hoy si no se indica.
- El reporte mensual debe ser fácil de leer por ChatGPT.
```
