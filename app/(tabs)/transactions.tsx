import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { db } from "../../src/db/client";
import { transactions } from "../../src/db/schema";
import { desc } from "drizzle-orm";
import { Transaction } from "../../src/models/types";

const TYPE_LABELS: Record<string, string> = {
  income: "Ingreso",
  expense: "Gasto",
  transfer: "Transferencia",
  exchange: "Cambio",
  balance_adjustment: "Ajuste",
};

const TYPE_COLORS: Record<string, string> = {
  income: "#43A047",
  expense: "#E53935",
  transfer: "#1E88E5",
  exchange: "#FB8C00",
  balance_adjustment: "#8E24AA",
};

export default function TransactionsScreen() {
  const [txs, setTxs] = useState<Transaction[]>([]);

  useEffect(() => {
    db.select()
      .from(transactions)
      .orderBy(desc(transactions.date))
      .then((rows) =>
        setTxs(
          rows.map((r) => ({
            id: r.id,
            type: r.type as Transaction["type"],
            date: r.date,
            fromAccountId: r.fromAccountId ?? undefined,
            toAccountId: r.toAccountId ?? undefined,
            amountFrom: r.amountFrom ?? undefined,
            amountTo: r.amountTo ?? undefined,
            currencyFrom: r.currencyFrom as any,
            currencyTo: r.currencyTo as any,
            exchangeRate: r.exchangeRate ?? undefined,
            categoryId: r.categoryId ?? undefined,
            sourceId: r.sourceId ?? undefined,
            note: r.note ?? undefined,
            createdAt: r.createdAt,
            updatedAt: r.updatedAt,
          }))
        )
      )
      .catch(console.error);
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={txs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const amount =
            item.type === "income"
              ? item.amountTo
              : item.amountFrom;
          const currency =
            item.type === "income" ? item.currencyTo : item.currencyFrom;
          const color = TYPE_COLORS[item.type] ?? "#444";

          return (
            <View style={styles.row}>
              <View style={[styles.typeBadge, { backgroundColor: color + "22" }]}>
                <Text style={[styles.typeText, { color }]}>
                  {TYPE_LABELS[item.type]}
                </Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.date}>{item.date}</Text>
                {item.note ? (
                  <Text style={styles.note} numberOfLines={1}>
                    {item.note}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.amount, { color }]}>
                {amount != null
                  ? `${currency} ${amount.toLocaleString("es-AR")}`
                  : "-"}
              </Text>
            </View>
          );
        }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 70,
    alignItems: "center",
  },
  typeText: { fontSize: 11, fontWeight: "700" },
  info: { flex: 1 },
  date: { fontSize: 12, color: "#888" },
  note: { fontSize: 13, color: "#333" },
  amount: { fontSize: 15, fontWeight: "700" },
});
