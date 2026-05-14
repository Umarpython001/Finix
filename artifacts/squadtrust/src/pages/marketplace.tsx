import { useState } from "react";
import { useLocation } from "wouter";
import {
  useListServices,
  useGetMarketplaceStats,
  useGetFeaturedVendors,
} from "@workspace/api-client-react";
import { TrustScore } from "@/components/trust-score";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import {
  Search,
  ShieldCheck,
  Users,
  Briefcase,
  Star,
  LogIn,
  LayoutDashboard,
} from "lucide-react";

const CATEGORIES = ["All", "Design", "Academic", "Errand", "Tech", "Food", "Other"];

export default function MarketplacePage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const { data: stats } = useGetMarketplaceStats();
  const { data: featured } = useGetFeaturedVendors();
  const { data: services, isLoading } = useListServices({
    search: search || undefined,
    category: category !== "All" ? category : undefined,
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <button onClick={() => setLocation("/")} className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="font-bold text-lg">SquadTrust</span>
          </button>
          <div className="flex items-center gap-2">
            {user ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLocation(user.role === "vendor" ? "/dashboard/vendor" : "/dashboard/student")}
                data-testid="link-dashboard"
              >
                <LayoutDashboard className="w-4 h-4 mr-1" />
                Dashboard
              </Button>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => setLocation("/login")}>Sign In</Button>
                <Button size="sm" onClick={() => setLocation("/register")}>Join</Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary/10 via-background to-background border-b border-border py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" className="text-xs">AI-Powered</Badge>
            <Badge variant="outline" className="text-xs">Campus Marketplace</Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2 tracking-tight">
            Find Trusted Campus Services
          </h1>
          <p className="text-muted-foreground text-sm mb-6 max-w-md">
            Every vendor is ranked by our AI Trust Score — a combination of star ratings and sentiment analysis that catches fake reviews automatically.
          </p>

          {/* Stats row */}
          {stats && (
            <div className="flex flex-wrap gap-4 mb-6">
              {[
                { icon: Users, label: "Vendors", value: stats.totalVendors },
                { icon: Briefcase, label: "Services", value: stats.totalServices },
                { icon: Star, label: "Jobs Done", value: stats.totalCompletedJobs },
                { icon: ShieldCheck, label: "Avg Trust", value: `${stats.averageTrustScore.toFixed(1)}/10` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 text-sm">
                  <Icon className="w-4 h-4 text-primary" />
                  <span className="text-muted-foreground">{label}:</span>
                  <span className="font-semibold">{value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              className="pl-9 bg-card"
              placeholder="Search services..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Featured vendors */}
        {featured && featured.length > 0 && !search && category === "All" && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Top Trusted Vendors
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {featured.map((v) => (
                <button
                  key={v.vendorId}
                  data-testid={`card-featured-vendor-${v.vendorId}`}
                  onClick={() => setLocation(`/vendor/${v.vendorId}`)}
                  className="flex-shrink-0 bg-card border border-border rounded-xl p-4 text-left hover:border-primary/50 transition-colors w-52"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm truncate">{v.vendorName}</span>
                    {v.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                  </div>
                  <TrustScore score={v.trustScore} size="sm" />
                  <p className="text-xs text-muted-foreground mt-2 truncate">{v.topServiceTitle}</p>
                  <p className="text-xs font-medium mt-1">₦{v.topServicePrice.toLocaleString()}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Category filter */}
        <div className="flex gap-2 flex-wrap mb-6">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              data-testid={`filter-category-${cat}`}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                category === cat
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border hover:border-primary/50 text-muted-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Services grid */}
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Services — ranked by trust score
          </h2>
          {services && (
            <span className="text-xs text-muted-foreground">{services.length} found</span>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        ) : services && services.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service) => (
              <button
                key={service.id}
                data-testid={`card-service-${service.id}`}
                onClick={() => setLocation(`/service/${service.id}`)}
                className="bg-card border border-border rounded-xl p-5 text-left hover:border-primary/50 hover:shadow-sm transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <Badge variant="secondary" className="text-xs">{service.category}</Badge>
                  <TrustScore score={service.vendorTrustScore} size="sm" />
                </div>
                <h3 className="font-semibold text-sm mb-1 group-hover:text-primary transition-colors">
                  {service.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                  {service.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{service.vendorName}</span>
                  <span className="font-bold text-sm">₦{service.price.toLocaleString()}</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No services found</p>
            {(search || category !== "All") && (
              <button
                onClick={() => { setSearch(""); setCategory("All"); }}
                className="text-primary text-sm mt-2 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
