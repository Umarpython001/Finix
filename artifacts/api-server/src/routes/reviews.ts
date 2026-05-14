import { Router } from "express";
import { db } from "@workspace/db";
import { reviewsTable, jobsTable, usersTable, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateReviewBody } from "@workspace/api-zod";
import { analyzeAndUpdateTrust } from "../lib/trust-engine";
import { logger } from "../lib/logger";

const router = Router();

router.post("/", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreateReviewBody.safeParse(req.body);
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
    res.status(403).json({ error: "Only the client can review this job" });
    return;
  }

  if (job.status !== "completed") {
    res.status(400).json({ error: "Job must be completed before reviewing" });
    return;
  }

  const existing = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.jobId, parsed.data.jobId));

  if (existing.length > 0) {
    res.status(400).json({ error: "Job already reviewed" });
    return;
  }

  const [review] = await db
    .insert(reviewsTable)
    .values({
      jobId: parsed.data.jobId,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    })
    .returning();

  analyzeAndUpdateTrust(review.id).catch((err) => {
    logger.error({ err, reviewId: review.id }, "Trust engine error");
  });

  const [reviewer] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  res.status(201).json({
    ...review,
    reviewerName: reviewer?.name ?? null,
  });
});

router.get("/vendor/:vendorId", async (req, res) => {
  const vendorId = parseInt(req.params.vendorId);
  if (isNaN(vendorId)) {
    res.status(400).json({ error: "Invalid vendorId" });
    return;
  }

  const reviews = await db
    .select({
      id: reviewsTable.id,
      jobId: reviewsTable.jobId,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      sentimentScore: reviewsTable.sentimentScore,
      isFlagged: reviewsTable.isFlagged,
      createdAt: reviewsTable.createdAt,
      reviewerName: usersTable.name,
    })
    .from(reviewsTable)
    .innerJoin(jobsTable, eq(reviewsTable.jobId, jobsTable.id))
    .innerJoin(usersTable, eq(jobsTable.clientId, usersTable.id))
    .innerJoin(servicesTable, eq(jobsTable.serviceId, servicesTable.id))
    .where(eq(servicesTable.vendorId, vendorId));

  res.json(reviews);
});

export default router;
