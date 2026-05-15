import { logger } from "./logger";

const SQUAD_BASE_URL = "https://sandbox-api-d.squadco.com";

function getSecretKey(): string {
  const key = process.env.SQUAD_SECRET_KEY;
  if (!key) {
    throw new Error("SQUAD_SECRET_KEY is not set. Cannot process payments.");
  }
  return key;
}

export async function generatePaymentLink(
  jobId: number,
  amount: number,
  email: string
): Promise<{ paymentUrl: string; reference: string }> {
  const key = getSecretKey();
  const reference = `squadtrust-job-${jobId}-${Date.now()}`;

  const response = await fetch(`${SQUAD_BASE_URL}/transaction/initiate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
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
    throw new Error(`Failed to initiate payment with Squad: ${err}`);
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
  const key = getSecretKey();

  const response = await fetch(`${SQUAD_BASE_URL}/payout/transfer`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      account_number: vendorSubaccount,
      amount: Math.round(amount * 100),
      currency_id: "NGN",
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    logger.error({ err, vendorSubaccount }, "Squad disbursement failed");
    return false;
  }

  return true;
}

export async function createSubaccount(
  displayName: string,
  email: string,
  bankAccountNumber: string,
  bankCode: string
): Promise<string> {
  const key = getSecretKey();

  const response = await fetch(`${SQUAD_BASE_URL}/sub_users`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      display_name: displayName,
      account_name: displayName,
      email,
      bank_account_number: bankAccountNumber,
      bank_code: bankCode,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    logger.error({ err }, "Squad subaccount creation failed");
    throw new Error(`Failed to create Squad subaccount: ${err}`);
  }

  const data = (await response.json()) as {
    data?: { sub_merchant_id?: string };
  };

  const subaccountId = data.data?.sub_merchant_id;
  if (!subaccountId) {
    throw new Error("Squad subaccount creation did not return a valid ID");
  }

  return subaccountId;
}
