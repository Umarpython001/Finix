import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, vendorProfilesTable, reviewsTable, jobsTable, servicesTable } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import { UpsertVendorProfileBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const vendors = await db
    .select({
      id: vendorProfilesTable.id,
      userId: vendorProfilesTable.userId,
      bio: vendorProfilesTable.bio,
      trustScore: vendorProfilesTable.trustScore,
      squadSubaccountId: vendorProfilesTable.squadSubaccountId,
      isVerified: vendorProfilesTable.isVerified,
      createdAt: vendorProfilesTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(vendorProfilesTable)
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .orderBy(desc(vendorProfilesTable.trustScore));

  const result = await Promise.all(
    vendors.map(async (v) => {
      const [{ reviewCount }] = await db
        .select({ reviewCount: count() })
        .from(reviewsTable)
        .innerJoin(jobsTable, eq(reviewsTable.jobId, jobsTable.id))
        .innerJoin(servicesTable, eq(jobsTable.serviceId, servicesTable.id))
        .where(eq(servicesTable.vendorId, v.id));
      return { ...v, totalReviews: Number(reviewCount) };
    })
  );

  res.json(result);
});

router.get("/me", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [vendor] = await db
    .select({
      id: vendorProfilesTable.id,
      userId: vendorProfilesTable.userId,
      bio: vendorProfilesTable.bio,
      trustScore: vendorProfilesTable.trustScore,
      squadSubaccountId: vendorProfilesTable.squadSubaccountId,
      isVerified: vendorProfilesTable.isVerified,
      createdAt: vendorProfilesTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(vendorProfilesTable)
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .where(eq(vendorProfilesTable.userId, userId));

  if (!vendor) {
    res.status(404).json({ error: "Vendor profile not found" });
    return;
  }

  const [{ reviewCount }] = await db
    .select({ reviewCount: count() })
    .from(reviewsTable)
    .innerJoin(jobsTable, eq(reviewsTable.jobId, jobsTable.id))
    .innerJoin(servicesTable, eq(jobsTable.serviceId, servicesTable.id))
    .where(eq(servicesTable.vendorId, vendor.id));

  res.json({ ...vendor, totalReviews: Number(reviewCount) });
});

router.put("/me", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = UpsertVendorProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(vendorProfilesTable)
    .where(eq(vendorProfilesTable.userId, userId));

  let vendor;
  if (existing.length > 0) {
    [vendor] = await db
      .update(vendorProfilesTable)
      .set({ bio: parsed.data.bio, squadSubaccountId: parsed.data.squadSubaccountId ?? null })
      .where(eq(vendorProfilesTable.userId, userId))
      .returning();
  } else {
    [vendor] = await db
      .insert(vendorProfilesTable)
      .values({ userId, bio: parsed.data.bio, squadSubaccountId: parsed.data.squadSubaccountId ?? null })
      .returning();
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  res.json({ ...vendor, userName: user?.name ?? null, userEmail: user?.email ?? null, totalReviews: 0 });
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [vendor] = await db
    .select({
      id: vendorProfilesTable.id,
      userId: vendorProfilesTable.userId,
      bio: vendorProfilesTable.bio,
      trustScore: vendorProfilesTable.trustScore,
      squadSubaccountId: vendorProfilesTable.squadSubaccountId,
      isVerified: vendorProfilesTable.isVerified,
      createdAt: vendorProfilesTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(vendorProfilesTable)
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .where(eq(vendorProfilesTable.id, id));

  if (!vendor) {
    res.status(404).json({ error: "Vendor not found" });
    return;
  }

  const [{ reviewCount }] = await db
    .select({ reviewCount: count() })
    .from(reviewsTable)
    .innerJoin(jobsTable, eq(reviewsTable.jobId, jobsTable.id))
    .innerJoin(servicesTable, eq(jobsTable.serviceId, servicesTable.id))
    .where(eq(servicesTable.vendorId, vendor.id));

  res.json({ ...vendor, totalReviews: Number(reviewCount) });
});

export default router;
