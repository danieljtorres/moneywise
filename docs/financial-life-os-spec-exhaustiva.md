# Financial Life OS
## Especificación funcional y técnica exhaustiva

**Versión:** 1.0  
**Objetivo:** diseñar una aplicación móvil/web para controlar finanzas personales, patrimonio, deudas, inversiones, objetivos financieros, tarjetas, cashflow, divisas, analytics e inteligencia artificial aplicada.

---

# 1. Visión general del producto

La aplicación no debe ser simplemente una app para registrar gastos.

Debe ser un **sistema operativo financiero personal**: un lugar donde el usuario pueda entender, controlar, proyectar y mejorar toda su vida financiera.

La visión principal es crear una herramienta que responda preguntas reales, no solamente que almacene datos.

Preguntas que la app debe poder responder:

```text
¿Cuánto dinero tengo realmente?
¿Cuánto debo realmente?
¿Cuánto estoy construyendo de patrimonio?
¿Cuánto gasto por mes?
¿Dónde se me está yendo la plata?
¿Qué porcentaje de mis ingresos viene de cada fuente?
¿Cuánto tengo invertido?
¿Cuánto valen mis inversiones hoy?
¿Cuánto me falta para comprar una casa?
¿Cuánto me falta para un viaje?
¿Cuánto estoy pagando de deuda?
¿Cuánto de mis pagos de deuda es capital y cuánto es interés?
¿Cuánto subió mi deuda UVA?
¿Estoy mejor o peor que hace 6 meses?
¿Qué gastos están creciendo sin que me dé cuenta?
¿Qué puedo recortar sin afectar demasiado mi vida?
```

La aplicación debe funcionar como una mezcla entre:

```text
billetera financiera personal
+
tracker patrimonial
+
gestor de deudas
+
gestor de inversiones
+
planner de objetivos
+
dashboard analítico
+
copiloto financiero con IA
```

---

# 2. Problema que resuelve

Las apps tradicionales de finanzas personales suelen fallar por varios motivos:

1. Exigen cargar demasiados movimientos manuales.
2. No entienden bien múltiples monedas.
3. No manejan bien deudas con cuotas.
4. No modelan correctamente tarjetas de crédito.
5. No distinguen entre gasto real, deuda y pago de deuda.
6. No calculan patrimonio neto de forma útil.
7. No integran inversiones manuales.
8. No permiten goals realistas.
9. No funcionan bien para usuarios LATAM.
10. No entienden particularidades como dólar, pesos, efectivo, MercadoPago, cuotas, UVA, hipotecas, tarjetas, resúmenes PDF, brokers y cambios manuales de divisa.

La app debe diseñarse especialmente para una realidad financiera donde el usuario puede tener:

```text
- ingresos en USD
- ingresos en ARS
- cuentas bancarias
- Wise
- efectivo
- MercadoPago
- brokers
- tarjetas de crédito
- deudas en pesos
- deudas en dólares
- deudas indexadas
- gastos con tarjeta
- pagos en cuotas
- goals
- inversiones
- familia
- gastos recurrentes
- cambios de divisa
```

---

# 3. Filosofía de diseño

La filosofía principal debe ser:

```text
Mínima fricción.
Máxima claridad.
Máximo control.
```

La app no debe convertirse en una segunda contabilidad.

El usuario no debería sentir:

> “Tengo que trabajar para mantener la app actualizada.”

Debería sentir:

> “La app me ayuda a entender mi plata sin esfuerzo innecesario.”

Esto implica que la app debe:

- automatizar lo que pueda,
- sugerir clasificaciones,
- aprender patrones,
- importar PDFs,
- agrupar información,
- permitir ajustes manuales,
- mostrar gráficos claros,
- permitir vistas simples y avanzadas,
- evitar doble conteo,
- y ofrecer insights útiles.

---

# 4. Principios funcionales

## 4.1 Separar flujo de caja, gasto, deuda y patrimonio

Uno de los errores más comunes en apps financieras es mezclar todo.

La app debe distinguir:

```text
Ingreso real
Entrada por deuda
Gasto real
Pago de deuda
Transferencia
Cambio de divisa
Inversión
Ajuste patrimonial
```

Ejemplo:

Un préstamo de MercadoPago por 2.000.000 ARS no es un ingreso real.

Es:

```text
+2.000.000 ARS en cuenta
-2.000.000 ARS en deuda
```

Patrimonio neto:

```text
0 ARS de mejora real
```

En cambio, un salario sí es ingreso real.

```text
+4.800 USD
```

Ese dinero aumenta patrimonio si no se gasta.

---

## 4.2 El pago de tarjeta no debe duplicar gasto

Si el resumen de tarjeta ya representa consumos pasados, pagar la tarjeta no debe crear otro gasto duplicado.

Modelo correcto:

```text
Resumen de tarjeta
→ crea deuda

Pago de tarjeta
→ reduce deuda
→ reduce saldo de cuenta
```

Esto permite analizar:

```text
gasto generado
vs
cashflow de pago
vs
deuda pendiente
```

---

## 4.3 Las deudas deben tener vida propia

Una deuda no es un simple gasto.

Una deuda tiene:

```text
origen
moneda
capital
interés
índice
saldo
cuotas
vencimientos
pagos
estado
historial
documentos
```

Por eso debe existir un módulo específico de deudas.

---

## 4.4 Los goals deben conectarse al dinero real

Un goal no debe ser solo una barra bonita.

Debe poder conectarse a:

```text
cuentas
ahorros
inversiones
deuda
financiación
tarjetas
```

Ejemplo:

```text
Goal: Pala de pádel
Costo: 600 USD

Ahorrado: 300 USD
Financiado tarjeta: 300 USD
Estado: cumplido parcialmente por ahorro + deuda
```

---

## 4.5 Las inversiones deben poder gestionarse sin APIs

La app debe permitir llevar inversiones aunque no se conecte a brokers.

Debe funcionar como un ledger manual:

```text
compré X unidades
a Y precio
con Z comisión
en tal fecha
```

Esto permite saber:

```text
cuánto aporté
cuánto vale hoy
cuánto gané/perdí
qué porcentaje del patrimonio representa
```

---

# 5. Dominios principales

La app se divide en los siguientes dominios:

```text
1. Cuentas
2. Movimientos
3. Categorías
4. Divisas
5. Deudas
6. Tarjetas
7. Préstamos
8. Inversiones
9. Goals
10. Patrimonio
11. Analytics
12. Notificaciones
13. IA
14. Documentos
15. Configuración
```

---

# 6. Cuentas

Las cuentas representan lugares donde existe dinero o activos líquidos.

Ejemplos:

```text
Santander ARS
Santander USD
Wise USD
MercadoPago ARS
Efectivo USD
Efectivo ARS
Balanz
Binance
Broker internacional
```

## 6.1 Tipos de cuentas

```text
BANK_ACCOUNT
CASH
DIGITAL_WALLET
BROKER
CRYPTO_WALLET
SAVINGS
INVESTMENT
OTHER
```

## 6.2 Datos de una cuenta

```text
id
userId
name
type
institution
currency
currentBalance
calculatedBalance
manualBalanceOverride
includeInNetWorth
color
icon
createdAt
updatedAt
archivedAt
```

## 6.3 Saldo calculado vs saldo manual

La app debe calcular el saldo en base a movimientos.

Pero también debe permitir ajustes.

Ejemplo:

```text
Saldo calculado: 540.000 ARS
Saldo real: 500.000 ARS
Diferencia: -40.000 ARS
Motivo: gastos en efectivo no registrados
```

Esto genera un movimiento de tipo:

```text
BALANCE_ADJUSTMENT
```

---

# 7. Movimientos

Un movimiento representa un evento financiero.

## 7.1 Tipos de movimientos

```text
INCOME
EXPENSE
TRANSFER
FX_EXCHANGE
DEBT_PAYMENT
INVESTMENT_BUY
INVESTMENT_SELL
DIVIDEND
INTEREST_RECEIVED
FEE
REFUND
BALANCE_ADJUSTMENT
LOAN_DISBURSEMENT
```

## 7.2 Campos principales

```text
id
userId
type
amount
currency
accountId
destinationAccountId
categoryId
subcategoryId
debtId
investmentId
goalId
date
description
notes
tags
source
attachmentId
createdAt
updatedAt
```

## 7.3 Ejemplo de ingreso

```text
Tipo: INCOME
Cuenta: Wise USD
Monto: 4.800 USD
Fuente: Trabajo principal
Fecha: 01/06/2026
```

## 7.4 Ejemplo de transferencia

```text
Tipo: TRANSFER
Origen: Wise USD
Destino: Santander USD
Monto: 2.000 USD
```

## 7.5 Ejemplo de cambio de divisa

```text
Tipo: FX_EXCHANGE
Origen: Wise USD
Monto origen: 1.000 USD
Destino: MercadoPago ARS
Monto destino: 1.400.000 ARS
Tasa: 1400
Comisión: 10 USD
```

---

# 8. Categorías y subcategorías

El sistema debe permitir categorías personalizadas.

Ejemplo:

```text
Comida
 ├── Supermercado
 ├── Delivery
 ├── Restaurantes
 └── Carnicería
```

```text
Deportes
 ├── Pádel
 ├── Tenis
 ├── Gimnasio
 └── Equipamiento
```

```text
Familia
 ├── Guardería
 ├── Colegio
 ├── Ropa
 └── Salud
```

## 8.1 Funciones necesarias

- crear categoría
- crear subcategoría
- editar categoría
- fusionar categorías
- ocultar categoría
- asignar color
- asignar icono
- marcar como fija o variable
- marcar como esencial o discrecional

## 8.2 Categorías fijas vs variables

La app debe distinguir:

```text
Gastos fijos
Gastos variables
Gastos extraordinarios
Gastos financieros
```

Ejemplo:

```text
Alquiler → fijo
Rappi → variable
Pala nueva → extraordinario
Intereses tarjeta → financiero
```

---

# 9. Divisas y cambios de moneda

El soporte multi-moneda es central.

## 9.1 Monedas soportadas

```text
ARS
USD
EUR
UVA
USDT
BTC
ETH
otras
```

## 9.2 Cambio de divisa

La app debe registrar:

```text
moneda origen
monto origen
moneda destino
monto destino
tasa aplicada
comisión
cuenta origen
cuenta destino
fecha
nota
```

Ejemplo:

```text
Cambio:
1.000 USD → 1.400.000 ARS
Tasa: 1400
Origen: Wise
Destino: Efectivo ARS
```

## 9.3 Tasas manuales

La app debe permitir cargar tasas manuales porque en LATAM hay múltiples referencias:

```text
dólar oficial
dólar MEP
dólar blue
dólar cripto
tasa real usada por usuario
```

Lo importante no es solo saber la tasa oficial.

Lo importante es saber:

> a qué tasa real cambió el usuario.

---

# 10. Deudas

Las deudas son un dominio crítico.

Una deuda representa una obligación futura.

## 10.1 Tipos de deuda

```text
CREDIT_CARD_STATEMENT
PERSONAL_LOAN
MERCADOPAGO_LOAN
BANK_LOAN
MORTGAGE
CAR_LOAN
INSTALLMENT_PLAN
FAMILY_LOAN
OTHER
```

## 10.2 Campos principales

```text
id
userId
name
type
status
currency
originalAmount
currentBalance
principalBalance
interestBalance
indexAdjustmentBalance
startDate
endDate
nextDueDate
interestType
interestRate
interestRatePeriod
indexType
indexBaseValue
indexCurrentValue
paymentFrequency
installmentsTotal
installmentsPaid
lender
linkedAccountId
notes
createdAt
updatedAt
```

---

# 11. Moneda de la deuda

Cada deuda debe tener una moneda propia.

Ejemplos:

```text
Tarjeta Visa ARS → ARS
Amex USD → USD
Préstamo familiar → USD
Hipoteca UVA → UVA
Préstamo banco → ARS
Auto prendario → ARS
```

La moneda de la deuda no siempre es la moneda del pago.

Ejemplo:

```text
Deuda: USD
Pago: ARS equivalente
Tasa usada: 1400
```

O:

```text
Deuda: UVA
Pago: ARS
Valor UVA actual: X
```

## 11.1 Moneda base vs moneda de visualización

La app debe permitir:

```text
Ver deuda en moneda original
Ver deuda convertida a USD
Ver deuda convertida a ARS
```

Ejemplo:

```text
Hipoteca:
100.000 UVA
125.000.000 ARS
89.285 USD equivalentes
```

---

# 12. Tipos de deuda según actualización

Las deudas pueden ser:

```text
FIXED
VARIABLE_INTEREST
INDEXED
FOREIGN_CURRENCY
MIXED
```

## 12.1 Deuda fija

Ejemplo:

```text
Préstamo familiar
5.000 USD
sin interés
500 USD por mes
```

## 12.2 Deuda con interés fijo

Ejemplo:

```text
Préstamo personal
2.000.000 ARS
12 cuotas
TNA 70%
```

## 12.3 Deuda con tasa variable

Ejemplo:

```text
Préstamo bancario
Tasa BADLAR + spread
```

## 12.4 Deuda indexada

Ejemplo:

```text
Hipoteca UVA
Saldo en UVA
Pago en ARS
Actualiza por valor UVA
```

## 12.5 Deuda en moneda extranjera

Ejemplo:

```text
Préstamo en USD
Saldo: 5.000 USD
Pago puede hacerse en ARS o USD
```

---

# 13. Deudas UVA

Las deudas UVA merecen un tratamiento especial.

Una deuda UVA no debe guardarse únicamente como pesos.

Debe guardarse como:

```text
cantidad de UVAs adeudadas
+
valor actual de UVA
=
saldo actualizado en pesos
```

## 13.1 Ejemplo base

```text
Hipoteca UVA
Capital inicial: 80.000.000 ARS
Valor UVA inicial: 800 ARS
Deuda inicial: 100.000 UVA
```

Si luego el valor UVA sube:

```text
Valor UVA actual: 1.250 ARS
Saldo UVA: 100.000 UVA
Saldo actualizado: 125.000.000 ARS
```

La app debe mostrar:

```text
Saldo original: 80.000.000 ARS
Saldo actual: 125.000.000 ARS
Variación: +45.000.000 ARS
Variación porcentual: +56.25%
```

## 13.2 Campos específicos para UVA

```text
indexType: UVA
originalIndexValue
currentIndexValue
principalInIndexUnits
currentBalanceInARS
lastIndexUpdateDate
indexSource
manualIndexOverride
```

## 13.3 Actualización del valor UVA

La app debería soportar:

```text
actualización manual
actualización automática vía fuente pública
importación desde tabla
actualización por usuario
```

Como MVP, puede ser manual.

Ejemplo:

```text
Valor UVA al contratar: 800
Valor UVA hoy: 1.250
```

Luego, en una versión avanzada, podría consultar una fuente oficial o API pública.

## 13.4 Gráfico de evolución UVA

Debe mostrar:

```text
Valor UVA
Saldo en pesos
Cuota mensual
Relación cuota / ingreso
```

Ejemplo:

```text
Enero      118M
Febrero    121M
Marzo      125M
Abril      129M
```

## 13.5 Insight útil

La app no solo debe decir:

```text
Tu cuota subió.
```

Debe contextualizar:

```text
Tu cuota UVA subió 4.1% este mes.
Tus ingresos en USD equivalentes subieron 2.3%.
La cuota representa ahora 18% de tus ingresos mensuales.
```

O:

```text
La deuda en pesos subió 3.800.000 ARS este mes por actualización UVA.
En USD equivalente, la deuda bajó 1.2% por movimiento del tipo de cambio.
```

Esto es fundamental en Argentina, porque el usuario puede tener deuda que sube en ARS pero baja en USD.

---

# 14. Intereses

La app debe poder modelar intereses.

## 14.1 Tipos de interés

```text
NONE
FIXED_RATE
VARIABLE_RATE
COMPOUND
SIMPLE
PENALTY
```

## 14.2 Periodicidad

```text
mensual
anual
diaria
por cuota
```

## 14.3 Ejemplo préstamo con interés

```text
Préstamo MercadoPago
Capital: 2.000.000 ARS
Cuotas: 12
Cuota mensual: 240.000 ARS
Total pagado: 2.880.000 ARS
Interés total: 880.000 ARS
```

La app debe separar:

```text
capital
interés
cargos
impuestos
seguro
```

## 14.4 Pago de cuota

Ejemplo:

```text
Cuota 1/12
Total: 240.000 ARS
Capital: 150.000 ARS
Interés: 80.000 ARS
Cargos: 10.000 ARS
```

Al pagar:

```text
Cuenta Santander: -240.000
Deuda capital: -150.000
Gasto financiero: +90.000
```

Esto permite saber cuánto dinero realmente se fue a interés.

---

# 15. Amortización

La app debe soportar sistemas de amortización.

## 15.1 Tipos

```text
FRENCH
GERMAN
AMERICAN
CUSTOM
UNKNOWN
```

## 15.2 Sistema francés

Cuota más estable al inicio, con más interés al principio y más capital al final.

Debe mostrar:

```text
Cuota
Capital
Interés
Saldo restante
```

## 15.3 Sistema alemán

Capital más constante, cuota decreciente.

## 15.4 Custom

Para MercadoPago, tarjetas o préstamos poco claros, el usuario puede cargar cuotas manuales.

---

# 16. Flujo de creación de deuda

## 16.1 Crear deuda manual

Pantalla:

```text
Nueva deuda
```

Campos:

```text
Nombre
Tipo
Moneda
Monto original
Fecha inicio
Fecha final
Tiene interés: sí/no
Tasa
Cantidad de cuotas
Fecha de vencimiento
Cuenta de pago habitual
Notas
```

## 16.2 Crear deuda indexada

Si el usuario elige:

```text
Tipo: Hipoteca
Moneda/Índice: UVA
```

Se muestran campos:

```text
Monto original en ARS
Valor UVA inicial
Cantidad de UVAs
Valor UVA actual
Fecha de actualización
```

La app puede calcular:

```text
Monto original / valor UVA inicial = deuda en UVA
```

## 16.3 Crear deuda desde resumen

Para tarjeta:

```text
Subir PDF
→ parsear resumen
→ confirmar total
→ confirmar vencimiento
→ crear deuda tipo CREDIT_CARD_STATEMENT
```

---

# 17. Pagos de deuda

Todo pago de deuda es un egreso de caja.

Pero internamente debe distribuirse.

## 17.1 Pago simple

```text
Deuda: Visa Mayo
Monto: 1.850.000 ARS
Cuenta: Santander
```

Resultado:

```text
Santander: -1.850.000
Visa Mayo: saldo 0
```

## 17.2 Pago parcial

```text
Deuda: Visa Mayo
Saldo: 1.850.000
Pago: 900.000
Pendiente: 950.000
```

La deuda queda activa.

## 17.3 Pago con moneda distinta

Ejemplo:

```text
Deuda: 620 USD
Pago desde cuenta ARS
Tasa usada: 1400
Monto ARS: 868.000
```

La app registra:

```text
egreso ARS
cancelación deuda USD
tasa utilizada
```

## 17.4 Pago de cuota con capital/interés

```text
Cuota préstamo
Total: 240.000
Capital: 150.000
Interés: 90.000
```

Resultado:

```text
Cuenta: -240.000
Deuda: -150.000
Gasto financiero: 90.000
```

---

# 18. Pantalla de detalle de deuda

Toda deuda debe tener una pantalla detallada.

## 18.1 Tabs sugeridas

```text
[ Resumen ]
[ Pagos ]
[ Cuotas ]
[ Intereses ]
[ Evolución ]
[ Documentos ]
[ Configuración ]
```

## 18.2 Tab Resumen

Debe mostrar:

```text
Saldo actual
Moneda
Saldo equivalente USD/ARS
Próximo vencimiento
Cuota próxima
Estado
Progreso pagado
```

## 18.3 Tab Pagos

Lista de pagos realizados:

```text
05/06 Pago desde Santander 900.000 ARS
08/06 Pago desde Wise 680 USD
```

## 18.4 Tab Cuotas

```text
Cuota 1/12 pagada
Cuota 2/12 pendiente
Cuota 3/12 futura
```

## 18.5 Tab Intereses

Debe mostrar:

```text
Interés acumulado
Interés pagado
Interés pendiente
Tasa aplicada
```

## 18.6 Tab Evolución

Gráficos:

```text
saldo restante
cuota mensual
interés pagado
valor UVA
deuda equivalente USD
```

## 18.7 Tab Documentos

Adjuntos:

```text
contrato
PDF resumen
comprobante de pago
captura
factura
```

---

# 19. Tarjetas como deuda especial

Las tarjetas son un subtipo de deuda.

Pero tienen comportamiento propio.

## 19.1 Datos de tarjeta

```text
nombre
banco
marca
moneda principal
fecha de cierre
fecha de vencimiento
límite
saldo actual
resúmenes
```

## 19.2 Resumen de tarjeta

Cada resumen genera una deuda independiente.

Ejemplo:

```text
Visa Santander - Mayo 2026
Total: 1.850.000 ARS
Vencimiento: 10/06
Estado: pendiente
```

## 19.3 Cierre y vencimiento

La app debe distinguir:

```text
fecha de cierre
fecha de vencimiento
```

Ejemplo:

```text
Cierre: 25/05
Vencimiento: 10/06
```

La IA puede advertir:

```text
Tu tarjeta cierra en 3 días.
Si evitas usarla, el resumen cerraría en aproximadamente 1.850.000 ARS.
```

O:

```text
Compra después del cierre para que entre en el siguiente resumen.
```

## 19.4 Vista de consumos

Aunque no se registren manualmente, al importar el PDF se puede mostrar:

```text
lista de consumos como home banking
```

Esto permite análisis sin cargar manualmente cada operación.

---

# 20. Goals

Los goals representan objetivos financieros.

## 20.1 Tipos de goals

```text
COMPRA
VIAJE
CASA
AUTO
EMERGENCIA
INVERSION
EDUCACION
FAMILIA
OTRO
```

## 20.2 Estados

```text
PLANNED
IN_PROGRESS
PARTIALLY_FUNDED
COMPLETED
FINANCED
CANCELLED
PAUSED
```

## 20.3 Goal financiado parcialmente

Ejemplo:

```text
Goal: Nevera
Costo: 1.000 USD

Ahorrado: 500 USD
Tarjeta: 500 USD
Estado: cumplido con deuda
```

La app debe mostrar:

```text
Progreso ahorro: 50%
Financiado: 50%
Deuda generada: 500 USD
```

## 20.4 Goal conectado a inversión

Ejemplo:

```text
Goal: Casa
Meta: 90.000 USD

Fondos asociados:
- Balanz: 25.000 USD
- Wise: 10.000 USD
- Cash: 5.000 USD
```

Progreso:

```text
40.000 / 90.000 = 44%
```

## 20.5 Predicción de fecha

La app debe calcular:

```text
si ahorras X por mes
cuándo llegas
```

Ejemplo:

```text
Ahorro mensual promedio: 2.500 USD
Faltante: 50.000 USD
Tiempo estimado: 20 meses
```

---

# 21. Inversiones

La app debe permitir llevar inversiones manuales.

## 21.1 Activos

```text
ETF
Acción
CEDEAR
Cripto
Fondo común
Bono
Obligación negociable
Negocio privado
Otro
```

## 21.2 Operaciones

```text
BUY
SELL
DIVIDEND
INTEREST
DEPOSIT
WITHDRAWAL
FEE
SPLIT
ADJUSTMENT
```

## 21.3 Ejemplo compra

```text
Activo: SPY
Cantidad: 4.25
Precio: 520 USD
Comisión: 4 USD
Cuenta: Balanz
Goal: Retiro
```

## 21.4 Métricas

```text
capital aportado
valor actual
ganancia realizada
ganancia no realizada
rentabilidad %
precio promedio
comisiones
dividendos
```

## 21.5 Precios actuales

La app puede usar:

```text
precio manual
precio por API pública
precio importado
```

MVP:

```text
actualización manual
```

Versión avanzada:

```text
integraciones de mercado
```

---

# 22. Patrimonio neto

El patrimonio es:

```text
Activos - Pasivos
```

## 22.1 Activos

```text
cash
bancos
brokers
cripto
inversiones
propiedades
```

## 22.2 Pasivos

```text
tarjetas
préstamos
hipoteca
cuotas
deudas familiares
```

## 22.3 Dashboard

Ejemplo:

```text
Wise USD:            8.500
Efectivo USD:        3.200
Santander ARS:   1.400.000
Balanz:             18.750
Tarjetas:          -2.300.000
Hipoteca UVA:    -100.000 UVA

Patrimonio neto:
XXX USD
```

---

# 23. Analytics

Toda sección debe poder convertirse en gráficos.

## 23.1 Tipos de gráficos

```text
barras
torta
línea
área
stacked bars
evolución temporal
heatmap
```

## 23.2 Filtros

```text
este mes
mes pasado
3 meses
6 meses
12 meses
personalizado
```

## 23.3 Moneda

```text
moneda original
ARS
USD
USD equivalente
ARS equivalente
```

## 23.4 Analytics de gastos

```text
Supermercado 32%
Tarjetas 24%
Alquiler 18%
Deportes 7%
```

## 23.5 Analytics de deudas

```text
Visa 45%
Amex 20%
MercadoPago 15%
Hipoteca 20%
```

## 23.6 Analytics de ingresos

```text
Trabajo principal USD 58%
Trabajo secundario USD 21%
ARS 15%
Otros 6%
```

## 23.7 Analytics de UVA

```text
valor UVA
saldo en ARS
saldo en USD
cuota mensual
relación cuota/ingreso
```

---

# 24. Notificaciones

La app debe funcionar como asistente preventivo.

## 24.1 Notificaciones de vencimiento

```text
Visa vence mañana
Alquiler vence en 2 días
Cuota MercadoPago vence hoy
```

## 24.2 Notificaciones inteligentes

```text
Tus gastos en delivery subieron 48%
Tu deuda de tarjeta creció 3 meses seguidos
Tu cuota UVA subió 4.1%
```

## 24.3 Notificaciones accionables

```text
Visa vence hoy — 1.850.000 ARS
[Registrar pago]
[Posponer]
[Ver resumen]
```

## 24.4 Notificaciones predictivas con IA

La IA aprende patrones.

Ejemplos:

```text
Generalmente pagas el alquiler entre el 1 y el 10.
Los últimos meses lo pagaste el 4 y el 5.
¿Quieres que te recuerde el día 3?
```

```text
Tu Visa cierra en 3 días.
Si no la usas hasta el cierre, el resumen cerraría cerca de 1.850.000 ARS.
```

```text
Sueles pagar Amex un día antes del vencimiento.
Este mes vence el 12.
```

```text
Luego de cobrar Deel normalmente cambias entre 1.000 y 1.500 USD a ARS.
¿Quieres registrar un cambio?
```

---

# 25. IA aplicada

La IA no debe ser decorativa.

Debe servir para:

```text
reducir carga manual
detectar patrones
predecir comportamiento
clasificar movimientos
interpretar PDFs
generar insights
simular escenarios
```

## 25.1 Clasificación automática

```text
Rappi Turbo → supermercado
RES → carnicería
Oxford High School → educación
```

## 25.2 Detección de recurrentes

```text
Netflix
Spotify
ChatGPT
Seguro médico
Alquiler
```

## 25.3 Insights

```text
Este mes gastaste 22% más que el promedio.
La mayor diferencia vino de delivery y deportes.
```

## 25.4 Chat financiero contextual

Ejemplos:

```text
¿Por qué gasté tanto este mes?
¿Cuánto puedo invertir sin afectar mis goals?
¿Cuánto me falta para la casa?
¿Qué pasa si reduzco Rappi 30%?
¿Qué pasa si adelanto cuotas?
```

## 25.5 Simulador

Debe permitir:

```text
hipoteca
inversiones
viaje
compra auto
pago de deuda
aporte mensual
```

---

# 26. Documentos

La app debe permitir adjuntar documentos.

Ejemplos:

```text
PDF resumen tarjeta
comprobante transferencia
contrato préstamo
factura
captura home banking
recibo alquiler
```

---

# 27. Stack técnico sugerido

## 27.1 Mobile

```text
React Native + Expo
```

## 27.2 Web

```text
Next.js
```

## 27.3 Backend

```text
Node.js + TypeScript
NestJS o Fastify
```

## 27.4 Base de datos

```text
PostgreSQL
```

## 27.5 ORM

```text
Prisma
```

## 27.6 Archivos

```text
S3 compatible storage
```

## 27.7 IA

```text
OpenAI / Anthropic
Embeddings
Clasificación semántica
PDF parsing
```

## 27.8 Jobs

```text
cron jobs
workers
colas
notificaciones push
actualización índices
```

---

# 28. Modelo de datos sugerido

Entidades principales:

```text
User
Account
Transaction
Category
Debt
DebtPayment
DebtInstallment
CreditCard
CreditCardStatement
StatementItem
InvestmentAccount
InvestmentAsset
InvestmentTransaction
Goal
NotificationRule
Document
ExchangeRate
IndexValue
AIInsight
```

---

# 29. MVP sugerido

## Fase 1

```text
cuentas
movimientos
categorías
cambios de divisa
goals
deudas simples
tarjetas manuales
dashboard básico
```

## Fase 2

```text
importación PDF tarjetas
analytics
gráficos
notificaciones
inversiones manuales
```

## Fase 3

```text
IA clasificación
IA insights
predicciones
deudas UVA
simulaciones
```

## Fase 4

```text
integraciones brokers
sincronización bancaria
modo familia
advisor financiero
```

---

# 30. Conclusión

La app debe ser un producto diseñado para dar claridad financiera real.

No debe limitarse a decir:

```text
gastaste X
```

Debe ayudar a entender:

```text
por qué gastaste X
cómo cambió respecto al pasado
qué impacto tiene en tus goals
qué impacto tiene en tu patrimonio
qué deberías mirar antes de tomar decisiones
```

La visión final es:

```text
Financial Life OS
```

Un sistema operativo financiero personal para controlar:

```text
dinero
deuda
patrimonio
inversiones
goals
riesgo
futuro
```

