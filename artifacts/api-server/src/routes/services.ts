import { Router } from "express";
import { db } from "@workspace/db";
import { servicesTable, vendorProfilesTable, usersTable } from "@workspace/db";
import { eq, desc, ilike, and } from "drizzle-orm";
import { CreateServiceBody, UpdateServiceBody } from "@workspace/api-zod";

const router = Router();

router.get("/my", async (req, res) => {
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
    res.json([]);
    return;
  }

  const myServices = await db
    .select({
      id: servicesTable.id,
      vendorId: servicesTable.vendorId,
      title: servicesTable.title,
      description: servicesTable.description,
      price: servicesTable.price,
      category: servicesTable.category,
      createdAt: servicesTable.createdAt,
      vendorTrustScore: vendorProfilesTable.trustScore,
      vendorName: usersTable.name,
    })
    .from(servicesTable)
    .innerJoin(vendorProfilesTable, eq(servicesTable.vendorId, vendorProfilesTable.id))
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .where(eq(servicesTable.vendorId, vendor.id))
    .orderBy(desc(servicesTable.createdAt));

  res.json(myServices);
});

router.get("/", async (req, res) => {
  const { category, search } = req.query as { category?: string; search?: string };

  let conditions = [];
  if (category) conditions.push(eq(servicesTable.category, category));
  if (search) conditions.push(ilike(servicesTable.title, `%${search}%`));

  const services = await db
    .select({
      id: servicesTable.id,
      vendorId: servicesTable.vendorId,
      title: servicesTable.title,
      description: servicesTable.description,
      price: servicesTable.price,
      category: servicesTable.category,
      createdAt: servicesTable.createdAt,
      vendorTrustScore: vendorProfilesTable.trustScore,
      vendorName: usersTable.name,
    })
    .from(servicesTable)
    .innerJoin(vendorProfilesTable, eq(servicesTable.vendorId, vendorProfilesTable.id))
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(vendorProfilesTable.trustScore));

  res.json(services);
});

router.post("/", async (req, res) => {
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
    res.status(403).json({ error: "Vendor profile required" });
    return;
  }

  const parsed = CreateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [service] = await db
    .insert(servicesTable)
    .values({ ...parsed.data, vendorId: vendor.id })
    .returning();

  res.status(201).json({
    ...service,
    vendorTrustScore: vendor.trustScore,
    vendorName: null,
  });
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [service] = await db
    .select({
      id: servicesTable.id,
      vendorId: servicesTable.vendorId,
      title: servicesTable.title,
      description: servicesTable.description,
      price: servicesTable.price,
      category: servicesTable.category,
      createdAt: servicesTable.createdAt,
      vendorTrustScore: vendorProfilesTable.trustScore,
      vendorName: usersTable.name,
    })
    .from(servicesTable)
    .innerJoin(vendorProfilesTable, eq(servicesTable.vendorId, vendorProfilesTable.id))
    .innerJoin(usersTable, eq(vendorProfilesTable.userId, usersTable.id))
    .where(eq(servicesTable.id, id));

  if (!service) {
    res.status(404).json({ error: "Service not found" });
    return;
  }

  res.json(service);
});

router.patch("/:id", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  const parsed = UpdateServiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [vendor] = await db
    .select()
    .from(vendorProfilesTable)
    .where(eq(vendorProfilesTable.userId, userId));

  if (!vendor) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, id));

  if (!service || service.vendorId !== vendor.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db
    .update(servicesTable)
    .set(parsed.data)
    .where(eq(servicesTable.id, id))
    .returning();

  res.json({ ...updated, vendorTrustScore: vendor.trustScore, vendorName: null });
});

router.delete("/:id", async (req, res) => {
  const userId = req.session!.userId as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);

  const [vendor] = await db
    .select()
    .from(vendorProfilesTable)
    .where(eq(vendorProfilesTable.userId, userId));

  if (!vendor) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [service] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, id));

  if (!service || service.vendorId !== vendor.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db.delete(servicesTable).where(eq(servicesTable.id, id));
  res.status(204).send();
});

export default router;
