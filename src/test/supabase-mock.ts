export type MockQueryResult = {
  data?: unknown;
  error?: { code?: string; message?: string } | null;
};

export function createQueryChain(
  resolve: (state: Record<string, unknown>) => MockQueryResult | Promise<MockQueryResult>,
) {
  const state: Record<string, unknown> = {};
  const result = () => Promise.resolve(resolve(state));
  const chain: Record<string, unknown> = {};

  const returnChain = () => chain;

  Object.assign(chain, {
    select: returnChain,
    eq: (column: string, value: unknown) => {
      state[column] = value;
      return chain;
    },
    in: (column: string, values: unknown[]) => {
      state[column] = values;
      return chain;
    },
    order: returnChain,
    limit: returnChain,
    maybeSingle: () => result(),
    single: () => result(),
    then: (onFulfilled: (value: MockQueryResult) => unknown, onRejected?: (reason: unknown) => unknown) =>
      result().then(onFulfilled, onRejected),
    catch: (onRejected: (reason: unknown) => unknown) => result().catch(onRejected),
    finally: (onFinally: () => void) => result().finally(onFinally),
  });

  return chain;
}
