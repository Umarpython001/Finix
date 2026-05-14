import { logger } from "./logger";

const SQUAD_SECRET_KEY = process.env.SQUAD_SECRET_KEY;
const SQUAD_BASE_URL = "https://sandbox-api-d.squadco.com";

export async function generatePaymentLink(
  jobId: number,
  amount: number,
  email: string
): Promise<{ paymentUrl: string; reference: string }> {
  const reference = `squadtrust-job-${jobId}-${Date.now()}`;

  if (!SQUAD_SECRET_KEY) {
    logger.warn("SQUAD_SECRET_KEY not set — using mock payment link");
    return {
      paymentUrl: `https://checkout.squadco.com/mock?ref=${reference}`,
      reference,
    };
  }

  const response = await fetch(`${SQUAD_BASE_URL}/transaction/initiate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SQUAD_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: Math.round(amount * 100),
      initiate_type: "inline",
      currency: "NGN",
      transaction_ref: reference,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    logger.error({ err, jobId }, "Squad payment initiation failed");
    throw new Error("Failed to initiate payment with Squad");
  }

  const data = (await response.json()) as {
    data?: { checkout_url?: string; transaction_ref?: string };
  };

  return {
    paymentUrl: data.data?.checkout_url ?? "",
    reference: data.data?.transaction_ref ?? reference,
  };
}

export async function disburseFunds(
  vendorSubaccount: string,
  amount: number
): Promise<boolean> {
  if (!SQUAD_SECRET_KEY) {
    logger.warn("SQUAD_SECRET_KEY not set — mock disbursement");
    return true;
  }

  const response = await fetch(`${SQUAD_BASE_URL}/payout/transfer`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SQUAD_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      subaccount_id: vendorSubaccount,
      amount: Math.round(amount * 100),
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    logger.error({ err, vendorSubaccount }, "Squad disbursement failed");
    return false;
  }

  return true;
}
