import Sentiment from "sentiment";
import { db } from "@workspace/db";
import { reviewsTable, vendorProfilesTable, jobsTable, servicesTable } from "@workspace/db";
import { eq, avg } from "drizzle-orm";
import { logger } from "./logger";

const sentiment = new Sentiment();

export function analyzeSentiment(text: string): number {
  const result = sentiment.analyze(text);
  const score = result.score;
  const words = result.words.length || 1;
  const normalized = Math.max(-1, Math.min(1, score / (words * 2)));
  return normalized;
}

export async function analyzeAndUpdateTrust(reviewId: number): Promise<void> {
  const [review] = await db
    .select()
    .from(reviewsTable)
    .where(eq(reviewsTable.id, reviewId));

  if (!review) {
    logger.warn({ reviewId }, "Review not found for trust update");
    return;
  }

  const sentimentScore = analyzeSentiment(review.comment);

  const isFlagged = sentimentScore < -0.5 && review.rating === 5;

  await db
    .update(reviewsTable)
    .set({ sentimentScore, isFlagged })
    .where(eq(reviewsTable.id, reviewId));

  if (isFlagged) {
    logger.info({ reviewId }, "Review flagged as anomaly — not updating trust score");
    return;
  }

  const [job] = await db
    .select({ serviceId: jobsTable.serviceId })
    .from(jobsTable)
    .where(eq(jobsTable.id, review.jobId));

  if (!job) return;

  const [service] = await db
    .select({ vendorId: servicesTable.vendorId })
    .from(servicesTable)
    .where(eq(servicesTable.id, job.serviceId));

  if (!service) return;

  const vendorReviews = await db
    .select({
      rating: reviewsTable.rating,
      sentimentScore: reviewsTable.sentimentScore,
      isFlagged: reviewsTable.isFlagged,
    })
    .from(reviewsTable)
    .innerJoin(jobsTable, eq(reviewsTable.jobId, jobsTable.id))
    .innerJoin(servicesTable, eq(jobsTable.serviceId, servicesTable.id))
    .where(eq(servicesTable.vendorId, service.vendorId));

  const validReviews = vendorReviews.filter((r) => !r.isFlagged);

  if (validReviews.length === 0) return;

  const avgRating =
    validReviews.reduce((sum, r) => sum + r.rating, 0) / validReviews.length;
  const avgSentiment =
    validReviews.reduce((sum, r) => sum + r.sentimentScore, 0) /
    validReviews.length;

  const ratingNormalized = (avgRating / 5) * 10;
  const sentimentNormalized = ((avgSentiment + 1) / 2) * 10;

  const newTrustScore = ratingNormalized * 0.6 + sentimentNormalized * 0.4;
  const clampedScore = Math.max(0, Math.min(10, newTrustScore));

  await db
    .update(vendorProfilesTable)
    .set({ trustScore: clampedScore })
    .where(eq(vendorProfilesTable.id, service.vendorId));

  logger.info(
    { vendorId: service.vendorId, newTrustScore: clampedScore },
    "Trust score updated"
  );
}
