import { useRoute, useLocation } from "wouter";
import {
  useGetService,
  useGetVendor,
  useListVendorReviews,
  useCreateJob,
  useInitiatePayment,
  getGetServiceQueryKey,
  getListVendorReviewsQueryKey,
} from "@workspace/api-client-react";
import { TrustScore } from "@/components/trust-score";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ShieldCheck, ExternalLink } from "lucide-react";
import { SentimentBadge } from "@/components/sentiment-badge";

export default function ServiceDetailPage() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/service/:id");
  const id = parseInt(params?.id ?? "0");
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: service, isLoading } = useGetService(id, {
    query: { enabled: !!id, queryKey: getGetServiceQueryKey(id) },
  });

  const { data: vendor } = useGetVendor(service?.vendorId ?? 0, {
    query: { enabled: !!service?.vendorId },
  });

  const { data: reviews } = useListVendorReviews(service?.vendorId ?? 0, {
    query: { enabled: !!service?.vendorId, queryKey: getListVendorReviewsQueryKey(service?.vendorId ?? 0) },
  });

  const createJob = useCreateJob({
    mutation: {
      onSuccess: (job) => {
        queryClient.invalidateQueries({ queryKey: getGetServiceQueryKey(id) });
        initiatePayment.mutate({ data: { jobId: job.id } });
      },
      onError: () => {
        toast({ title: "Could not book service", variant: "destructive" });
      },
    },
  });

  const initiatePayment = useInitiatePayment({
    mutation: {
      onSuccess: (res) => {
        toast({
          title: "Payment link ready",
          description: "Opening payment page...",
        });
        if (res.paymentUrl) {
          window.open(res.paymentUrl, "_blank");
        }
        setLocation("/dashboard/student");
      },
      onError: () => {
        toast({ title: "Payment initiation failed", variant: "destructive" });
      },
    },
  });

  function handleBook() {
    if (!user) { setLocation("/login"); return; }
    if (user.role === "vendor") { toast({ title: "Vendors cannot book services", variant: "destructive" }); return; }
    createJob.mutate({ data: { serviceId: id } });
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6 max-w-2xl mx-auto">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-40 w-full mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!service) return <div className="p-8 text-center text-muted-foreground">Service not found</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => setLocation("/")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-semibold">Service Details</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Service Card */}
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <Badge variant="secondary">{service.category}</Badge>
            <TrustScore score={service.vendorTrustScore} size="md" showLabel />
          </div>
          <h1 className="text-2xl font-bold mb-2">{service.title}</h1>
          <p className="text-muted-foreground mb-6">{service.description}</p>

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div>
              <p className="text-sm text-muted-foreground">Price</p>
              <p className="text-2xl font-bold">₦{service.price.toLocaleString()}</p>
            </div>
            <Button
              data-testid="button-book"
              size="lg"
              onClick={handleBook}
              disabled={createJob.isPending || initiatePayment.isPending}
            >
              {createJob.isPending || initiatePayment.isPending ? "Booking..." : "Book Now"}
            </Button>
          </div>
        </div>

        {/* Vendor info */}
        {vendor && (
          <div
            className="bg-card border border-border rounded-xl p-5 mb-6 cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => setLocation(`/vendor/${vendor.id}`)}
            data-testid={`card-vendor-${vendor.id}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold">{vendor.userName}</p>
                  {vendor.isVerified && <ShieldCheck className="w-4 h-4 text-primary" />}
                </div>
                <p className="text-sm text-muted-foreground">{vendor.bio}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <TrustScore score={vendor.trustScore} size="md" />
                <span className="text-xs text-muted-foreground">{vendor.totalReviews} reviews</span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs text-primary mt-3">
              <ExternalLink className="w-3 h-3" />
              <span>View full profile</span>
            </div>
          </div>
        )}

        {/* Reviews */}
        <h2 className="font-semibold mb-3">Reviews ({reviews?.length ?? 0})</h2>
        {reviews && reviews.length > 0 ? (
          <div className="space-y-3">
            {reviews.map((review) => (
              <div key={review.id} data-testid={`card-review-${review.id}`} className="bg-card border border-border rounded-xl p-4">
                {review.isFlagged && (
                  <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mb-3 dark:bg-amber-950/30 dark:border-amber-900 dark:text-amber-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Anomaly detected — review excluded from trust calculation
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
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">No reviews yet for this vendor.</p>
        )}
      </div>
    </div>
  );
}
