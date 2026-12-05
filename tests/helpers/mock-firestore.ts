/**
 * Lightweight in-memory Firestore mock for unit-testing Admin SDK transaction & timestamp logic
 * without connecting to live Cloud Firestore.
 */
export function createMockFirestore() {
  const store = new Map<string, Map<string, Record<string, any>>>();
  let seq = 1700000000000;

  const ensureCol = (name: string) => {
    let col = store.get(name);
    if (!col) {
      col = new Map();
      store.set(name, col);
    }
    return col;
  };

  const resolveFieldValues = (data: Record<string, any>): Record<string, any> => {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === "object" && (v.constructor?.name === "ServerTimestampTransform" || String(v).includes("ServerTimestamp"))) {
        seq += 1000;
        out[k] = new Date(seq);
      } else {
        out[k] = v;
      }
    }
    return out;
  };

  const makeDocRef = (colName: string, docId: string) => ({
    id: docId,
    path: `${colName}/${docId}`,
    get: async () => {
      const data = ensureCol(colName).get(docId);
      return {
        id: docId,
        exists: Boolean(data),
        data: () => (data ? { ...data } : undefined),
      };
    },
    set: async (data: Record<string, any>, opts?: { merge?: boolean }) => {
      const col = ensureCol(colName);
      const resolved = resolveFieldValues(data);
      const prev = opts?.merge ? col.get(docId) || {} : {};
      col.set(docId, { ...prev, ...resolved });
    },
  });

  const makeQuery = (
    colName: string,
    filters: Array<{ field: string; op: string; val: any }> = [],
    maxLimit?: number
  ) => ({
    where: (field: string, op: string, val: any) =>
      makeQuery(colName, [...filters, { field, op, val }], maxLimit),
    limit: (n: number) => makeQuery(colName, filters, n),
    get: async () => {
      const col = ensureCol(colName);
      let docs = Array.from(col.entries())
        .filter(([, data]) =>
          filters.every((f) => (f.op === "==" ? data[f.field] === f.val : false))
        )
        .map(([id, data]) => ({
          id,
          exists: true,
          data: () => ({ ...data }),
        }));
      if (typeof maxLimit === "number") {
        docs = docs.slice(0, maxLimit);
      }
      return {
        empty: docs.length === 0,
        size: docs.length,
        docs,
      };
    },
  });

  const firestore: any = {
    __store: store,
    __reset: () => store.clear(),
    collection: (colName: string) => ({
      doc: (docId: string) => makeDocRef(colName, docId),
      where: (field: string, op: string, val: any) =>
        makeQuery(colName, [{ field, op, val }]),
      limit: (n: number) => makeQuery(colName, [], n),
      get: async () => makeQuery(colName).get(),
    }),
    runTransaction: async <T>(fn: (tx: any) => Promise<T>): Promise<T> => {
      let wrote = false;
      const pendingWrites: Array<() => void> = [];
      const tx = {
        get: async (target: any) => {
          if (wrote) {
            throw new Error("FIRESTORE_TX_ERROR: Firestore transactions require all reads to be executed before all writes.");
          }
          return await target.get();
        },
        set: (docRef: any, data: Record<string, any>, opts?: { merge?: boolean }) => {
          wrote = true;
          pendingWrites.push(async () => {
            await docRef.set(data, opts);
          });
        },
      };
      const res = await fn(tx);
      for (const commitWrite of pendingWrites) {
        await commitWrite();
      }
      return res;
    },
  };

  return firestore;
}
