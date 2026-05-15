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
import { ShieldCheck, Banknote } from "lucide-react";

const setupSchema = z.object({
  bio: z.string().min(10, "Please write at least 10 characters"),
  bankAccountNumber: z.string().regex(/^\d{10}$/, "Must be a 10-digit account number").optional().or(z.literal("")),
  bankCode: z.string().min(3, "Enter a valid bank code").optional().or(z.literal("")),
});

type SetupForm = z.infer<typeof setupSchema>;

export default function VendorSetupPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<SetupForm>({
    resolver: zodResolver(setupSchema),
    defaultValues: { bio: "", bankAccountNumber: "", bankCode: "" },
  });

  const upsert = useUpsertVendorProfile({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Payout account connected successfully",
          description: "Your profile is set up and ready to receive payments.",
        });
        setLocation("/dashboard/vendor");
      },
      onError: (err: unknown) => {
        const message =
          err &&
          typeof err === "object" &&
          "data" in err &&
          err.data &&
          typeof err.data === "object" &&
          "error" in err.data
            ? String((err.data as { error: string }).error)
            : "Could not save profile. Check your bank details and try again.";
        toast({ title: "Setup failed", description: message, variant: "destructive" });
      },
    },
  });

  function onSubmit(values: SetupForm) {
    upsert.mutate({
      data: {
        bio: values.bio,
        bankAccountNumber: values.bankAccountNumber || undefined,
        bankCode: values.bankCode || undefined,
      },
    });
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
          <p className="text-muted-foreground text-sm">Tell students what you offer and connect your payout account</p>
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

              <div className="border border-border rounded-lg p-4 space-y-4 bg-muted/30">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Banknote className="w-4 h-4 text-primary" />
                  <span>Payout Account (optional — required to receive payments)</span>
                </div>

                <FormField
                  control={form.control}
                  name="bankAccountNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bank Account Number</FormLabel>
                      <FormControl>
                        <Input
                          data-testid="input-bank-account-number"
                          placeholder="0123456789"
                          maxLength={10}
                          inputMode="numeric"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bankCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bank Code</FormLabel>
                      <FormControl>
                        <Input
                          data-testid="input-bank-code"
                          placeholder="e.g. 058 (GTBank), 011 (FirstBank), 033 (UBA)"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button
                data-testid="button-save-profile"
                type="submit"
                className="w-full"
                disabled={upsert.isPending}
              >
                {upsert.isPending ? "Connecting account..." : "Complete Setup"}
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
