import { useLocation } from "wouter";
import {
  useGetVendorDashboard,
  useListJobs,
  useListMyServices,
  useDeleteService,
  getGetVendorDashboardQueryKey,
  getListMyServicesQueryKey,
  ListJobsRole,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { TrustScore } from "@/components/trust-score";
import { SentimentBadge } from "@/components/sentiment-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout } from "@workspace/api-client-react";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  LogOut,
  Plus,
  Trash2,
  Lock,
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  escrow: "bg-blue-100 text-blue-700 border-blue-200",
  completed: "bg-green-100 text-green-700 border-green-200",
  disputed: "bg-red-100 text-red-700 border-red-200",
};

export default function VendorDashboardPage() {
  const [, setLocation] = useLocation();
  const { user, refetchUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: dashboard, isLoading: dashLoading } = useGetVendorDashboard();
  const { data: jobs, isLoading: jobsLoading } = useListJobs({ role: ListJobsRole.vendor });
  const { data: myServices } = useListMyServices();

  const deleteService = useDeleteService({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMyServicesQueryKey() });
        toast({ title: "Service deleted" });
      },
    },
  });

  const logout = useLogout({
    mutation: {
      onSuccess: () => { refetchUser(); setLocation("/"); },
    },
  });

  if (!user) { setLocation("/login"); return null; }

  const escrowJobs = jobs?.filter((j) => j.status === "escrow") ?? [];
  const pendingJobs = jobs?.filter((j) => j.status === "pending") ?? [];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setLocation("/")} className="flex items-center gap-1.5">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span className="font-bold">SquadTrust</span>
            </button>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm font-medium">Vendor Dashboard</span>
          </div>
          <Button size="sm" variant="ghost" onClick={() => logout.mutate({})} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-1" /> Sign out
          </Button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Trust score hero */}
        <div className="bg-gradient-to-r from-primary/10 to-background border border-border rounded-xl p-6 mb-6">
          <p className="text-sm text-muted-foreground mb-2">Your AI Trust Score</p>
          {dashLoading ? (
            <Skeleton className="h-10 w-32" />
          ) : (
            <div className="flex items-end gap-4">
              <TrustScore score={dashboard?.trustScore} size="lg" showLabel />
              <div className="flex gap-1 mb-0.5">
                {dashboard && Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-2 w-4 rounded-sm ${i < Math.round(dashboard.trustScore) ? "bg-primary" : "bg-border"}`}
                  />
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            Score is calculated from star ratings (60%) and AI sentiment analysis (40%)
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {dashLoading ? (
            [...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : dashboard ? (
            [
              { label: "In Escrow", value: dashboard.escrowJobs, icon: Lock, color: "text-blue-600" },
              { label: "Pending", value: dashboard.pendingJobs, icon: Clock, color: "text-yellow-600" },
              { label: "Completed", value: dashboard.completedJobs, icon: CheckCircle2, color: "text-green-600" },
              { label: "Earnings", value: `₦${dashboard.totalEarnings.toLocaleString()}`, icon: DollarSign, color: "text-primary" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-card border border-border rounded-xl p-4">
                <Icon className={`w-5 h-5 ${color} mb-2`} />
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))
          ) : null}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Jobs */}
          <div>
            <h2 className="font-semibold mb-4">Active Jobs</h2>
            {jobsLoading ? (
              <div className="space-y-3">{[...Array(2)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
            ) : [...escrowJobs, ...pendingJobs].length > 0 ? (
              <div className="space-y-3">
                {[...escrowJobs, ...pendingJobs].map((job) => (
                  <div key={job.id} data-testid={`card-job-${job.id}`} className="bg-card border border-border rounded-xl p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-sm">{job.serviceName}</p>
                        <p className="text-xs text-muted-foreground">from {job.clientName ?? "Student"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {job.amount && <span className="font-bold text-sm">₦{job.amount.toLocaleString()}</span>}
                        <span className={`text-xs border px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[job.status]}`}>
                          {job.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-xl">
                <Clock className="w-6 h-6 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No active jobs</p>
              </div>
            )}
          </div>

          {/* My Services */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">My Services</h2>
              <Button size="sm" onClick={() => setLocation("/vendor/new-service")} data-testid="button-add-service">
                <Plus className="w-4 h-4 mr-1" /> Add Service
              </Button>
            </div>
            {myServices && myServices.length > 0 ? (
              <div className="space-y-3">
                {myServices.map((service) => (
                  <div key={service.id} data-testid={`card-my-service-${service.id}`} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{service.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs">{service.category}</Badge>
                        <span className="text-xs font-medium">₦{service.price.toLocaleString()}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      data-testid={`button-delete-service-${service.id}`}
                      onClick={() => deleteService.mutate({ id: service.id })}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-xl">
                <p className="text-sm mb-2">No services yet</p>
                <Button size="sm" onClick={() => setLocation("/vendor/new-service")}>
                  <Plus className="w-4 h-4 mr-1" /> Add your first service
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Recent reviews */}
        {dashboard?.recentReviews && dashboard.recentReviews.length > 0 && (
          <div className="mt-8">
            <h2 className="font-semibold mb-4">Recent Reviews</h2>
            <div className="space-y-3">
              {dashboard.recentReviews.map((review) => (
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
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
