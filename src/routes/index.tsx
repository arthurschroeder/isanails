import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Sparkles, Clock, CreditCard, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getServices, getStoreSettings } from "@/lib/services.functions";
import { formatCurrency } from "@/lib/pix";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Isa Nails — Pagamentos com Pix" },
      { name: "description", content: "Escolha seu serviço de unhas e pague com Pix de forma rápida e segura na Isa Nails." },
      { property: "og:title", content: "Isa Nails — Pagamentos com Pix" },
      { property: "og:description", content: "Escolha seu serviço de unhas e pague com Pix de forma rápida e segura na Isa Nails." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: ["services"],
        queryFn: () => getServices(),
      }),
      context.queryClient.ensureQueryData({
        queryKey: ["store-settings"],
        queryFn: () => getStoreSettings(),
      }),
    ]);
  },
  component: HomePage,
});

function HomePage() {
  const { data: services } = useSuspenseQuery({
    queryKey: ["services"],
    queryFn: () => getServices(),
  });
  const { data: settings } = useSuspenseQuery({
    queryKey: ["store-settings"],
    queryFn: () => getStoreSettings(),
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden bg-blush/30 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-cream/60 px-4 py-1.5 text-sm font-medium text-foreground">
            <Sparkles className="h-4 w-4 text-gold" />
            <span>Pagamento fácil e seguro com Pix</span>
          </div>
          <h1 className="heading-accent mb-6 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            {settings?.store_name || "Isa Nails"}
          </h1>
          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Escolha o serviço que deseja, gere o QR Code Pix e pague em segundos direto pelo app do seu banco.
          </p>
        </div>
      </section>

      {/* Services */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="heading-accent text-3xl font-semibold tracking-tight text-foreground">
              Nossos Serviços
            </h2>
            <p className="mt-6 text-muted-foreground">
              Clique no serviço para gerar o QR Code de pagamento.
            </p>
          </div>

          {services.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
              <Heart className="mx-auto h-10 w-10 text-muted-foreground/60" />
              <p className="mt-4 text-muted-foreground">
                Nenhum serviço cadastrado ainda. Volte em breve!
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <Card
                  key={service.id}
                  className="group flex flex-col overflow-hidden border-border/60 bg-card shadow-elegant transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    {service.image_url ? (
                      <img
                        src={service.image_url}
                        alt={service.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Sparkles className="h-12 w-12 text-muted-foreground/30" />
                      </div>
                    )}
                    <div className="absolute right-3 top-3 rounded-full bg-card/90 px-3 py-1 text-sm font-semibold text-primary shadow-sm backdrop-blur-sm">
                      {formatCurrency(service.price)}
                    </div>
                  </div>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xl font-semibold text-foreground">
                      {service.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {service.description && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {service.description}
                      </p>
                    )}
                    {service.duration_minutes ? (
                      <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{service.duration_minutes} min</span>
                      </div>
                    ) : null}
                  </CardContent>
                  <CardFooter className="pt-2">
                    <Button
                      asChild
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Link to="/pagamento/$id" params={{ id: service.id }}>
                        <CreditCard className="mr-2 h-4 w-4" />
                        Pagar com Pix
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
