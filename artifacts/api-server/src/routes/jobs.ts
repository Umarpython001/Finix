import { Router } from "express";
import { db } from "@workspace/db";
import {
  jobsTable,
  servicesTable,
  vendorProfilesTable,
  usersTable,
  reviewsTable,
  transactionsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateJobBody, UpdateJobStatusBody } from "@workspace/api-zod";
import { disburseFunds } from "../lib/squad-api";
import { logger } from "../lib/logger";

const router = Router();

async function enrichJob(job: typeof jobsTable.$inferSelect) {
  const [service] = await db
    .select({
      title: servicesTable.title,
      price: servicesTable.price,
      vendorId: servicesTable.vendorId,
    })
    .from(servicesTable)
    .where(eq(servicesTable.id, job.serviceId));

  const vendor = service
    ? await db
        .select({ id: vendorProfilesTable.id, userName: usersTable.name })
        .from(vendorProfilesTable)
        .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
        .where(eq(vendorProfilesTable.id, service.vendorId))
        .then((rows) => rows[0])
    : null;

  const [client] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, job.clientId));

  const existingReview = await db
    .select({ id: reviewsTable.id })
    .from(reviewsTable)
    .where(eq(reviewsTable.jobId, job.id));

  return {
    ...job,
    serviceName: service?.title ?? null,
    vendorName: vendor?.userName ?? null,
    vendorId: vendor?.id ?? null,
    clientName: client?.name ?? null,
    amount: job.amount ?? service?.price ?? null,
    hasReview: existingReview.length > 0,
  };
}

router.get("/", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { role, status } = req.query as { role?: string; status?: string };

  let jobs: (typeof jobsTable.$inferSelect)[] = [];

  if (role === "vendor") {
    const [vendor] = await db
      .select()
      .from(vendorProfilesTable)
      .where(eq(vendorProfilesTable.userId, userId));

    if (vendor) {
      const vendorServices = await db
        .select({ id: servicesTable.id })
        .from(servicesTable)
        .where(eq(servicesTable.vendorId, vendor.id));

      const serviceIds = vendorServices.map((s) => s.id);
      if (serviceIds.length > 0) {
        jobs = await db.select().from(jobsTable);
        jobs = jobs.filter((j) => serviceIds.includes(j.serviceId));
        if (status) {
          jobs = jobs.filter((j) => j.status === status);
        }
      }
    }
  } else {
    const conditions = [eq(jobsTable.clientId, userId)];
    jobs = await db.select().from(jobsTable).where(and(...conditions));
    if (status) {
      jobs = jobs.filter((j) => j.status === status);
    }
  }

  const enriched = await Promise.all(jobs.map(enrichJob));
  res.json(enriched);
});

router.post("/", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, parsed.data.serviceId));

  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  const [job] = await db
    .insert(jobsTable)
    .values({ clientId: userId, serviceId: parsed.data.serviceId, amount: service.price })
    .returning();

  const enriched = await enrichJob(job);
  res.status(201).json(enriched);
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(await enrichJob(job));
});

router.patch("/:id", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  const parsed = UpdateJobStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(jobsTable)
    .set({ status: parsed.data.status })
    .where(eq(jobsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(await enrichJob(updated));
});

router.post("/:id/complete", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  if (job.clientId !== userId) {
    res.status(403).json({ error: "Only the client can mark a job as complete" });
    return;
  }

  if (job.status !== "escrow") {
    res.status(400).json({ error: "Job must be in escrow before it can be completed" });
    return;
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, job.serviceId));

  const [vendor] = await db
    .select()
    .from(vendorProfilesTable)
    .where(eq(vendorProfilesTable.id, service?.vendorId ?? 0));

  if (!vendor?.squadSubaccountId) {
    res.status(400).json({ error: "Vendor has not set up their payout account" });
    return;
  }

  const disbursed = await disburseFunds(vendor.squadSubaccountId, job.amount ?? 0);
  if (!disbursed) {
    logger.error({ jobId: id }, "Fund disbursement failed");
    res.status(502).json({ error: "Payment disbursement failed. Please try again." });
    return;
  }

  const [updated] = await db
    .update(jobsTable)
    .set({ status: "completed" })
    .where(eq(jobsTable.id, id))
    .returning();

  const allTransactions = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.jobId, id));

  if (allTransactions.length > 0) {
    await db
      .update(transactionsTable)
      .set({ status: "disbursed" })
      .where(eq(transactionsTable.jobId, id));
  }

  logger.info({ jobId: id, vendorSubaccount: vendor.squadSubaccountId }, "Funds disbursed — job completed");

  res.json(await enrichJob(updated));
});

export default router;
