export function isPiBrowser() {
  return typeof window !== "undefined" && !!window.Pi && window.PI_READY;
}

// Require a Pi Browser environment signal before invoking wallet authentication UI.
export function isPiBrowserEnvironment() {
  if (!isPiBrowser()) return false;
  if (typeof navigator === "undefined") return false;
  return /PiBrowser|Pi Network/i.test(navigator.userAgent) || !!window.Pi.environment;
}

export function waitForPiReady(timeoutMs = 8000) {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.PI_READY) return Promise.resolve(true);
  const p = window.piReady || Promise.resolve(false);
  return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(false); }, timeoutMs); })]);
}

export async function onIncompletePaymentFound(payment) {
  try {
    await fetch("/api/pi/complete-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment }),
    });
  } catch {
    // Retry on next Pi authentication cycle
  }
}

export async function piLogin() {
  if (!isPiBrowser()) throw new Error("Not in Pi Browser");
  const auth = await window.Pi.authenticate(
    ["username", "payments", "wallet_address"],
    onIncompletePaymentFound
  );
  return auth;
}

export async function piPay(amount, memo, extraMetadata = {}) {
  if (!isPiBrowser()) throw new Error("Not in Pi Browser");
  return new Promise((resolve, reject) => {
    window.Pi.createPayment(
      { amount, memo, metadata: { app: "teos-bankchain", ...extraMetadata } },
      {
        onReadyForServerApproval: async (paymentId) => {
          try {
            await fetch("/api/pi/complete-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ paymentId, stage: "approval" }),
            });
          } catch {
            // handled by server
          }
        },
        onReadyForServerCompletion: async (paymentId, txid) => {
          try {
            await fetch("/api/pi/complete-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ paymentId, txid }),
            });
            resolve({ paymentId, txid });
          } catch (err) {
            reject(err);
          }
        },
        onCancel: () => reject(new Error("Payment cancelled")),
        onError: (e) => reject(e || new Error("Pi payment error")),
      }
    );
  });
}
