import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useUpsertVendorProfile } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ShieldCheck } from "lucide-react";

const setupSchema = z.object({
  bio: z.string().min(10, "Please write at least 10 characters"),
  squadSubaccountId: z.string().optional(),
});

type SetupForm = z.infer<typeof setupSchema>;

export default function VendorSetupPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<SetupForm>({
    resolver: zodResolver(setupSchema),
    defaultValues: { bio: "", squadSubaccountId: "" },
  });

  const upsert = useUpsertVendorProfile({
    mutation: {
      onSuccess: () => {
        toast({ title: "Profile setup complete!", description: "Welcome to SquadTrust." });
        setLocation("/dashboard/vendor");
      },
      onError: () => {
        toast({ title: "Could not save profile", variant: "destructive" });
      },
    },
  });

  function onSubmit(values: SetupForm) {
    upsert.mutate({ data: { bio: values.bio, squadSubaccountId: values.squadSubaccountId || undefined } });
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
            <span className="text-2xl font-bold tracking-tight">SquadTrust</span>
          </div>
          <h1 className="text-xl font-bold mb-1">Set Up Your Vendor Profile</h1>
          <p className="text-muted-foreground text-sm">Tell students what you offer</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio / Description</FormLabel>
                    <FormControl>
                      <Textarea
                        data-testid="input-bio"
                        placeholder="Tell students what services you offer, your experience, and why they should trust you..."
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="squadSubaccountId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Squad Subaccount ID (optional)</FormLabel>
                    <FormControl>
                      <Input data-testid="input-squad-id" placeholder="For receiving payments" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button data-testid="button-save-profile" type="submit" className="w-full" disabled={upsert.isPending}>
                {upsert.isPending ? "Saving..." : "Complete Setup"}
              </Button>
            </form>
          </Form>
          <button
            onClick={() => setLocation("/dashboard/vendor")}
            className="w-full text-center text-sm text-muted-foreground mt-3 hover:text-foreground transition-colors"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
