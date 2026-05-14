import { Router } from "express";
import { db } from "@workspace/db";
import {
  vendorProfilesTable,
  usersTable,
  servicesTable,
  jobsTable,
  reviewsTable,
  transactionsTable,
} from "@workspace/db";
import { eq, desc, count, sum, avg } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/featured", async (req, res) => {
  const vendors = await db
    .select({
      id: vendorProfilesTable.id,
      userId: vendorProfilesTable.userId,
      bio: vendorProfilesTable.bio,
      trustScore: vendorProfilesTable.trustScore,
      isVerified: vendorProfilesTable.isVerified,
      userName: usersTable.name,
    })
    .from(vendorProfilesTable)
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .orderBy(desc(vendorProfilesTable.trustScore))
    .limit(6);

  const result = await Promise.all(
    vendors.map(async (v) => {
      const topService = await db
        .select()
        .from(servicesTable)
        .where(eq(servicesTable.vendorId, v.id))
        .limit(1)
        .then((rows) => rows[0]);

      const [{ reviewCount }] = await db
        .select({ reviewCount: count() })
        .from(reviewsTable)
        .innerJoin(jobsTable, eq(reviewsTable.jobId, jobsTable.id))
        .innerJoin(servicesTable, eq(jobsTable.serviceId, servicesTable.id))
        .where(eq(servicesTable.vendorId, v.id));

      return {
        vendorId: v.id,
        vendorName: v.userName,
        trustScore: v.trustScore,
        bio: v.bio,
        isVerified: v.isVerified,
        topServiceTitle: topService?.title ?? "No services yet",
        topServicePrice: topService?.price ?? 0,
        topServiceCategory: topService?.category ?? "",
        totalReviews: Number(reviewCount),
      };
    })
  );

  res.json(result);
});

router.get("/stats", async (req, res) => {
  const [{ vendorCount }] = await db
    .select({ vendorCount: count() })
    .from(vendorProfilesTable);

  const [{ serviceCount }] = await db
    .select({ serviceCount: count() })
    .from(servicesTable);

  const completedJobs = await db
    .select()
    .from(jobsTable)
    .then((rows) => rows.filter((j) => j.status === "completed").length);

  const [{ avgTrust }] = await db
    .select({ avgTrust: avg(vendorProfilesTable.trustScore) })
    .from(vendorProfilesTable);

  const [{ studentCount }] = await db
    .select({ studentCount: count() })
    .from(usersTable)
    .where(eq(usersTable.role, "student"));

  res.json({
    totalVendors: Number(vendorCount),
    totalServices: Number(serviceCount),
    totalCompletedJobs: completedJobs,
    averageTrustScore: parseFloat((Number(avgTrust) || 5).toFixed(2)),
    totalStudents: Number(studentCount),
  });
});

router.get("/vendor", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [vendor] = await db
    .select()
    .from(vendorProfilesTable)
    .where(eq(vendorProfilesTable.userId, userId));

  if (!vendor) {
    res.status(404).json({ error: "Vendor profile not found" });
    return;
  }

  const myServices = await db
    .select({ id: servicesTable.id })
    .from(servicesTable)
    .where(eq(servicesTable.vendorId, vendor.id));

  const serviceIds = myServices.map((s) => s.id);

  const allJobs = await db.select().from(jobsTable);
  const vendorJobs = serviceIds.length > 0
    ? allJobs.filter((j) => serviceIds.includes(j.serviceId))
    : [];

  const escrowJobs = vendorJobs.filter((j) => j.status === "escrow").length;
  const completedJobs = vendorJobs.filter((j) => j.status === "completed").length;
  const pendingJobs = vendorJobs.filter((j) => j.status === "pending").length;

  const completedJobIds = vendorJobs
    .filter((j) => j.status === "completed")
    .map((j) => j.id);

  const allTransactions = await db.select().from(transactionsTable);
  const totalEarnings = completedJobIds.length > 0
    ? allTransactions
        .filter((t) => completedJobIds.includes(t.jobId) && t.status === "completed")
        .reduce((sum, t) => sum + t.amount, 0)
    : 0;

  const recentReviews = await db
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
    .where(eq(servicesTable.vendorId, vendor.id))
    .orderBy(desc(reviewsTable.createdAt))
    .limit(5);

  res.json({
    trustScore: vendor.trustScore,
    escrowJobs,
    completedJobs,
    pendingJobs,
    totalEarnings,
    recentReviews,
  });
});

router.get("/student", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const allJobs = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.clientId, userId));

  const activeJobs = allJobs.filter((j) =>
    ["pending", "escrow"].includes(j.status)
  ).length;
  const completedJobs = allJobs.filter((j) => j.status === "completed").length;

  const allTransactions = await db.select().from(transactionsTable);
  const jobIds = allJobs.map((j) => j.id);
  const totalSpent = allTransactions
    .filter((t) => jobIds.includes(t.jobId) && t.status === "completed")
    .reduce((sum, t) => sum + t.amount, 0);

  const recentJobsRaw = [...allJobs]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5);

  const recentJobs = await Promise.all(
    recentJobsRaw.map(async (job) => {
      const [service] = await db
        .select({ title: servicesTable.title, vendorId: servicesTable.vendorId })
        .from(servicesTable)
        .where(eq(servicesTable.id, job.serviceId));

      const [vendor] = service
        ? await db
            .select({ id: vendorProfilesTable.id, name: usersTable.name })
            .from(vendorProfilesTable)
            .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
            .where(eq(vendorProfilesTable.id, service.vendorId))
        : [];

      const existingReview = await db
        .select({ id: reviewsTable.id })
        .from(reviewsTable)
        .where(eq(reviewsTable.jobId, job.id));

      return {
        ...job,
        serviceName: service?.title ?? null,
        vendorName: vendor?.name ?? null,
        vendorId: vendor?.id ?? null,
        clientName: null,
        amount: job.amount,
        hasReview: existingReview.length > 0,
      };
    })
  );

  res.json({
    activeJobs,
    completedJobs,
    totalSpent,
    recentJobs,
  });
});

export default router;
