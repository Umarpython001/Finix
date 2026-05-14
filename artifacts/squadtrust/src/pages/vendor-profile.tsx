import { useRoute, useLocation } from "wouter";
import {
  useGetVendor,
  useListVendorReviews,
  useListServices,
  getGetVendorQueryKey,
  getListVendorReviewsQueryKey,
  getListServicesQueryKey,
} from "@workspace/api-client-react";
import { TrustScore } from "@/components/trust-score";
import { SentimentBadge } from "@/components/sentiment-badge";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function VendorProfilePage() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/vendor/:id");
  const id = parseInt(params?.id ?? "0");

  const { data: vendor, isLoading } = useGetVendor(id, {
    query: { enabled: !!id, queryKey: getGetVendorQueryKey(id) },
  });
  const { data: reviews } = useListVendorReviews(id, {
    query: { enabled: !!id, queryKey: getListVendorReviewsQueryKey(id) },
  });
  const { data: services } = useListServices(undefined, {
    query: { enabled: true, queryKey: getListServicesQueryKey() },
  });

  const vendorServices = services?.filter((s) => s.vendorId === id) ?? [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 max-w-2xl mx-auto">
        <Skeleton className="h-32 w-full mb-4" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!vendor) return <div className="p-8 text-center text-muted-foreground">Vendor not found</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => setLocation("/")} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-semibold">Vendor Profile</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-bold">{vendor.userName}</h1>
                {vendor.isVerified && (
                  <div className="flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" />
                    Verified
                  </div>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{vendor.bio}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 pt-3 border-t border-border">
            <TrustScore score={vendor.trustScore} size="lg" showLabel />
            <span className="text-sm text-muted-foreground">{vendor.totalReviews} reviews</span>
          </div>
        </div>

        <h2 className="font-semibold mb-3">Services ({vendorServices.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
          {vendorServices.map((service) => (
            <button
              key={service.id}
              data-testid={`card-service-${service.id}`}
              onClick={() => setLocation(`/service/${service.id}`)}
              className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/50 transition-colors"
            >
              <Badge variant="secondary" className="text-xs mb-2">{service.category}</Badge>
              <h3 className="font-semibold text-sm mb-1">{service.title}</h3>
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{service.description}</p>
              <p className="font-bold text-sm">₦{service.price.toLocaleString()}</p>
            </button>
          ))}
          {vendorServices.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-2">No services yet</p>
          )}
        </div>

        <h2 className="font-semibold mb-3">Reviews ({reviews?.length ?? 0})</h2>
        <div className="space-y-3">
          {reviews?.map((review) => (
            <div key={review.id} data-testid={`card-review-${review.id}`} className="bg-card border border-border rounded-xl p-4">
              {review.isFlagged && (
                <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mb-3 dark:bg-amber-950/30 dark:border-amber-900">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Anomaly detected — excluded from trust score
                </div>
              )}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{review.reviewerName ?? "Anonymous"}</span>
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={i < review.rating ? "text-amber-400" : "text-muted"}>★</span>
                    ))}
                  </div>
                </div>
                <SentimentBadge score={review.sentimentScore} />
              </div>
              <p className="text-sm text-muted-foreground">{review.comment}</p>
            </div>
          ))}
          {(!reviews || reviews.length === 0) && (
            <p className="text-sm text-muted-foreground">No reviews yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
