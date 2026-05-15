import { Router } from "express";
import { db } from "@workspace/db";
import {
  jobsTable,
  servicesTable,
  usersTable,
  vendorProfilesTable,
  transactionsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { InitiatePaymentBody } from "@workspace/api-zod";
import { generatePaymentLink } from "../lib/squad-api";
import { logger } from "../lib/logger";

const router = Router();

router.post("/initiate", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = InitiatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, parsed.data.jobId));

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  if (job.clientId !== userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, job.serviceId));

  const amount = job.amount ?? service?.price ?? 0;

  const { paymentUrl, reference } = await generatePaymentLink(
    job.id,
    amount,
    user.email
  );

  await db
    .insert(transactionsTable)
    .values({
      jobId: job.id,
      squadReference: reference,
      amount,
      status: "initiated",
    });

  await db
    .update(jobsTable)
    .set({ status: "pending" })
    .where(eq(jobsTable.id, job.id));

  res.json({ paymentUrl, reference, message: "Payment link generated" });
});

router.post("/webhook", async (req, res) => {
  const payload = req.body as {
    event?: string;
    data?: {
      transaction_ref?: string;
      transaction_status?: string;
    };
  };

  logger.info({ payload }, "Squad webhook received — full body");

  if (
    payload.event === "charge_completed" &&
    payload.data?.transaction_status === "success"
  ) {
    const reference = payload.data.transaction_ref;

    if (!reference) {
      logger.warn("Webhook missing transaction_ref");
      res.json({ status: "ok", message: "Missing reference" });
      return;
    }

    const [transaction] = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.squadReference, reference));

    if (transaction) {
      await db
        .update(transactionsTable)
        .set({ status: "success" })
        .where(eq(transactionsTable.id, transaction.id));

      await db
        .update(jobsTable)
        .set({ status: "escrow" })
        .where(eq(jobsTable.id, transaction.jobId));

      logger.info(
        { jobId: transaction.jobId, reference },
        "Payment confirmed — job moved to escrow"
      );
    } else {
      logger.warn({ reference }, "Webhook received but no matching transaction found");
    }
  }

  res.json({ status: "ok", message: "Webhook processed" });
});

router.get("/transactions", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userJobs = await db
    .select({ id: jobsTable.id })
    .from(jobsTable)
    .where(eq(jobsTable.clientId, userId));

  const jobIds = userJobs.map((j) => j.id);

  if (jobIds.length === 0) {
    res.json([]);
    return;
  }

  const transactions = await db.select().from(transactionsTable);
  const filtered = transactions.filter((t) => jobIds.includes(t.jobId));

  res.json(filtered);
});

export default router;
