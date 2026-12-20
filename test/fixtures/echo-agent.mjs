export default async function echo(input) {
  return {
    output: `echo: ${input.message}`,
    toolCalls: [{ name: "lookup", args: { q: input.message } }],
    usage: { inputTokens: 3, outputTokens: 2, costUsd: 0.001 },
  };
}

export const plain = (input) => `plain ${input.message}`;

export const broken = () => ({ toolCalls: "nope" });

export const notAFunction = 42;

export function waitForAbort(_input, { signal }) {
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(new Error("aborted by signal")));
  });
}
