type ErrorShape = {
  message?: unknown;
  shortMessage?: unknown;
};

export function explainTransactionError(error: unknown, fallback = "The transaction did not go through."): string {
  const value = error as ErrorShape | string | null;
  const raw =
    typeof value === "string"
      ? value
      : typeof value?.shortMessage === "string"
        ? value.shortMessage
        : typeof value?.message === "string"
          ? value.message
          : String(error ?? "");

  if (/user rejected|user denied|rejected the request|denied transaction/i.test(raw)) {
    return "The wallet request was canceled. Nothing was sent.";
  }
  if (/insufficient funds|insufficient balance|exceeds balance|exceeds the balance|gas required exceeds/i.test(raw)) {
    return "This wallet does not have enough testnet ETH for that amount and gas. Lower the amount and try again.";
  }
  if (/nonce too low|replacement transaction underpriced/i.test(raw)) {
    return "The wallet is out of sync with the network. Refresh the page and try again.";
  }
  if (/wrong network|unsupported chain|chain mismatch/i.test(raw)) {
    return "Switch the wallet to Base Sepolia and try again.";
  }
  if (/call revert|execution reverted/i.test(raw)) {
    return "The contract rejected this request. Check the amount and the raise status, then try again.";
  }
  const firstLine = raw.split("\n")[0]?.trim();
  return firstLine ? firstLine.slice(0, 240) : fallback;
}
