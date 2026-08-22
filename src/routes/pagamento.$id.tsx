import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, QrCode } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getServiceById } from "@/lib/services.functions";
import { formatCurrency } from "@/lib/pix";

export const Route = createFileRoute("/pagamento/$id")({
  head: ({ params }) => ({
    meta: [
      { title: "Pagamento com Pix — Isa Nails" },
      { name: "description", content: "Gere o QR Code Pix e pague seu serviço de unhas na Isa Nails." },
      { property: "og:title", content: "Pagamento com Pix — Isa Nails" },
      { property: "og:description", content: "Gere o QR Code Pix e pague seu serviço de unhas na Isa Nails." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context, params }) => {
    const service = await getServiceById({ data: { id: params.id } });

    if (!service) {
      throw notFound();
    }

    context.queryClient.setQueryData(["service", params.id], service);
  },
  component: PaymentPage,
});

function PaymentPage() {
  const { id } = Route.useParams();
  const { data: service } = useSuspenseQuery({
    queryKey: ["service", id],
    queryFn: () => getServiceById({ data: { id } }),
  });
  if (!service) return null;

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl">
        <Button
          asChild
          variant="ghost"
          className="mb-6 -ml-3 text-muted-foreground hover:text-foreground"
        >
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar aos serviços
          </Link>
        </Button>

        <Card className="overflow-hidden border-border/60 bg-card shadow-elegant">
          <div className="relative aspect-video overflow-hidden bg-muted">
            {service.image_url ? (
              <img
                src={service.image_url}
                alt={service.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <QrCode className="h-16 w-16 text-muted-foreground/30" />
              </div>
            )}
          </div>

          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-semibold text-foreground">
              {service.name}
            </CardTitle>
            <p className="mt-2 text-3xl font-semibold text-primary">
              {formatCurrency(service.price)}
            </p>
            {service.description && (
              <p className="mt-2 text-sm text-muted-foreground">{service.description}</p>
            )}
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="rounded-2xl border border-gold/30 bg-cream/50 p-6 text-center">
              <img
                src="/pix-isa-nails.png"
                alt="QR Code Pix"
                className="mx-auto aspect-square max-h-72 w-auto rounded-xl"
              />
            </div>

            <div className="rounded-xl bg-blush/30 p-4 text-center text-sm text-muted-foreground">
              Abra o app do seu banco e escaneie o QR Code para completar o pagamento.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
