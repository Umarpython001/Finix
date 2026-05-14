import { useState } from "react";
import { useLocation } from "wouter";
import {
  useGetStudentDashboard,
  useListJobs,
  useCompleteJob,
  useCreateReview,
  getGetStudentDashboardQueryKey,
  getListJobsQueryKey,
  ListJobsRole,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  LogOut,
  Star,
} from "lucide-react";
import { useLogout } from "@workspace/api-client-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  escrow: "bg-blue-100 text-blue-700 border-blue-200",
  completed: "bg-green-100 text-green-700 border-green-200",
  disputed: "bg-red-100 text-red-700 border-red-200",
};

interface ReviewDialogProps {
  jobId: number;
  open: boolean;
  onClose: () => void;
}

function ReviewDialog({ jobId, open, onClose }: ReviewDialogProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createReview = useCreateReview({
    mutation: {
      onSuccess: () => {
        toast({ title: "Review submitted!", description: "The vendor's trust score has been updated." });
        queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStudentDashboardQueryKey() });
        onClose();
      },
      onError: () => {
        toast({ title: "Could not submit review", variant: "destructive" });
      },
    },
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Leave a Review</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">Rating</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setRating(s)} data-testid={`star-${s}`}>
                  <Star className={`w-7 h-7 ${s <= rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium mb-2">Comment</p>
            <Textarea
              data-testid="input-review-comment"
              placeholder="Describe your experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>
          <Button
            data-testid="button-submit-review"
            className="w-full"
            disabled={!comment.trim() || createReview.isPending}
            onClick={() => createReview.mutate({ data: { jobId, rating, comment } })}
          >
            {createReview.isPending ? "Submitting..." : "Submit Review"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function StudentDashboardPage() {
  const [, setLocation] = useLocation();
  const { user, refetchUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reviewJobId, setReviewJobId] = useState<number | null>(null);

  const { data: dashboard, isLoading: dashLoading } = useGetStudentDashboard();
  const { data: jobs, isLoading: jobsLoading } = useListJobs({ role: ListJobsRole.client });

  const completeJob = useCompleteJob({
    mutation: {
      onSuccess: () => {
        toast({ title: "Job marked as complete!", description: "Funds have been released to the vendor." });
        queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStudentDashboardQueryKey() });
      },
      onError: () => {
        toast({ title: "Could not complete job", variant: "destructive" });
      },
    },
  });

  const logout = useLogout({
    mutation: {
      onSuccess: () => { refetchUser(); setLocation("/"); },
    },
  });

  if (!user) { setLocation("/login"); return null; }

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
            <span className="text-sm font-medium">Student Dashboard</span>
          </div>
          <Button size="sm" variant="ghost" onClick={() => logout.mutate({})} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-1" /> Sign out
          </Button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {dashLoading ? (
            [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : dashboard ? (
            [
              { label: "Active Jobs", value: dashboard.activeJobs, icon: Clock, color: "text-blue-600" },
              { label: "Completed", value: dashboard.completedJobs, icon: CheckCircle2, color: "text-green-600" },
              { label: "Total Spent", value: `₦${dashboard.totalSpent.toLocaleString()}`, icon: DollarSign, color: "text-primary" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-card border border-border rounded-xl p-4">
                <Icon className={`w-5 h-5 ${color} mb-2`} />
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))
          ) : null}
        </div>

        {/* Jobs list */}
        <h2 className="font-semibold mb-4">My Jobs</h2>
        {jobsLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        ) : jobs && jobs.length > 0 ? (
          <div className="space-y-3">
            {jobs.map((job) => (
              <div key={job.id} data-testid={`card-job-${job.id}`} className="bg-card border border-border rounded-xl p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm">{job.serviceName ?? "Service"}</p>
                    <p className="text-xs text-muted-foreground">by {job.vendorName ?? "Vendor"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {job.amount && <span className="font-bold text-sm">₦{job.amount.toLocaleString()}</span>}
                    <span className={`text-xs border px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[job.status]}`}>
                      {job.status}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  {job.status === "escrow" && (
                    <Button
                      size="sm"
                      data-testid={`button-complete-job-${job.id}`}
                      onClick={() => completeJob.mutate({ id: job.id })}
                      disabled={completeJob.isPending}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      Mark Complete & Release Funds
                    </Button>
                  )}
                  {job.status === "completed" && !job.hasReview && (
                    <Button
                      size="sm"
                      variant="outline"
                      data-testid={`button-review-job-${job.id}`}
                      onClick={() => setReviewJobId(job.id)}
                    >
                      <Star className="w-3.5 h-3.5 mr-1" />
                      Leave Review
                    </Button>
                  )}
                  {job.status === "completed" && job.hasReview && (
                    <span className="text-xs text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Review submitted
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Clock className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No jobs yet</p>
            <button onClick={() => setLocation("/")} className="text-primary text-sm mt-2 hover:underline">
              Browse services
            </button>
          </div>
        )}
      </div>

      {reviewJobId && (
        <ReviewDialog jobId={reviewJobId} open={true} onClose={() => setReviewJobId(null)} />
      )}
    </div>
  );
}
