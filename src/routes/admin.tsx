import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Check,
  Crown,
  Edit2,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Save,
  Settings,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  getAllServices,
  getStoreSettings,
  createService,
  updateService,
  deleteService,
  updateStoreSettings,
  setupInitialAdmin,
  getCurrentUserRole,
} from "@/lib/services.functions";
import { formatCurrency } from "@/lib/pix";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administração — Isa Nails" },
      { name: "description", content: "Gerencie serviços e configurações da Isa Nails." },
      { property: "og:title", content: "Administração — Isa Nails" },
      { property: "og:description", content: "Gerencie serviços e configurações da Isa Nails." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

interface ServiceFormData {
  id?: string;
  name: string;
  description: string;
  price: string;
  duration_minutes: string;
  image_url: string;
  active: boolean;
  sort_order: string;
}

const emptyService: ServiceFormData = {
  name: "",
  description: "",
  price: "",
  duration_minutes: "",
  image_url: "",
  active: true,
  sort_order: "0",
};

function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setIsLoadingUser(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  if (isLoadingUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              Administração
            </h1>
            <p className="text-muted-foreground">Gerencie serviços e configurações da loja.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao site
              </Link>
            </Button>
            {user ? (
              <Button variant="ghost" onClick={() => supabase.auth.signOut()}>
                <LogOut className="mr-2 h-4 w-4" />
                Sair
              </Button>
            ) : (
              <Button asChild>
                <Link to="/auth">
                  <LogIn className="mr-2 h-4 w-4" />
                  Entrar
                </Link>
              </Button>
            )}
          </div>
        </div>

        {!user ? (
          <Card className="border-border/60 bg-card p-8 text-center shadow-elegant">
            <p className="text-muted-foreground">
              Você precisa estar logado para gerenciar serviços e configurações.
            </p>
            <Button asChild className="mt-4 bg-primary text-primary-foreground hover:bg-primary/90">
              <Link to="/auth">Fazer login</Link>
            </Button>
          </Card>
        ) : (
          <AdminGate user={user} />
        )}
      </div>
    </div>
  );
}

function AdminGate({ user }: { user: User }) {
  const { data: role, isLoading, refetch } = useQuery({
    queryKey: ["user-role", user.id],
    queryFn: () => getCurrentUserRole(),
  });

  const handleSetupAdmin = async () => {
    try {
      const result = await setupInitialAdmin();
      if (result.promoted) {
        toast.success("Você agora é a administradora do sistema!");
        refetch();
      } else {
        toast.error("Já existe uma administradora. Apenas uma conta pode ser admin.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao configurar admin.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!role?.isAdmin) {
    return (
      <Card className="border-border/60 bg-card p-8 text-center shadow-elegant">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <Crown className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Acesso restrito</h2>
        <p className="mt-2 text-muted-foreground">
          Esta área é exclusiva para a administradora do sistema.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Apenas uma conta pode ter permissões de administração.
        </p>
        <Button onClick={handleSetupAdmin} className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90">
          <Crown className="mr-2 h-4 w-4" />
          Tornar-se administradora
        </Button>
      </Card>
    );
  }

  return <AdminTabs />;
}

function AdminTabs() {
  return (
    <Tabs defaultValue="services" className="w-full">
      <TabsList className="mb-6 grid w-full max-w-md grid-cols-2 bg-muted">
        <TabsTrigger value="services">Serviços</TabsTrigger>
        <TabsTrigger value="settings">Configurações</TabsTrigger>
      </TabsList>
      <TabsContent value="services">
        <ServicesManager />
      </TabsContent>
      <TabsContent value="settings">
        <SettingsManager />
      </TabsContent>
    </Tabs>
  );
}

function ServicesManager() {
  const {
    data: services = [],
    refetch,
    isLoading,
  } = useQuery({
    queryKey: ["admin-services"],
    queryFn: () => getAllServices(),
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<ServiceFormData>(emptyService);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const openNew = () => {
    setForm(emptyService);
    setDialogOpen(true);
  };

  const openEdit = (service: (typeof services)[number]) => {
    setForm({
      id: service.id,
      name: service.name,
      description: service.description || "",
      price: service.price.toString(),
      duration_minutes: service.duration_minutes?.toString() || "",
      image_url: service.image_url || "",
      active: service.active,
      sort_order: service.sort_order.toString(),
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price.replace(/[^0-9.,]/g, "").replace(",", ".")),
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : undefined,
        image_url: form.image_url,
        active: form.active,
        sort_order: Number(form.sort_order) || 0,
      };

      if (form.id) {
        await updateService({ data: { ...payload, id: form.id } });
        toast.success("Serviço atualizado com sucesso!");
      } else {
        await createService({ data: payload });
        toast.success("Serviço criado com sucesso!");
      }

      setDialogOpen(false);
      refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar serviço.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteService({ data: { id: deleteId } });
      toast.success("Serviço removido com sucesso!");
      refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao remover serviço.");
    } finally {
      setDeleteId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-foreground">Serviços cadastrados</h2>
        <Button onClick={openNew} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="mr-2 h-4 w-4" />
          Novo serviço
        </Button>
      </div>

      {services.length === 0 ? (
        <Card className="border-dashed border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Nenhum serviço cadastrado ainda.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Card key={service.id} className="border-border/60 bg-card shadow-elegant">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-start justify-between text-lg">
                  <span className="line-clamp-1">{service.name}</span>
                  <span
                    className={`ml-2 inline-flex h-2.5 w-2.5 shrink-0 rounded-full ${
                      service.active ? "bg-green-500" : "bg-muted-foreground/40"
                    }`}
                  />
                </CardTitle>
                <p className="text-lg font-semibold text-primary">{formatCurrency(service.price)}</p>
              </CardHeader>
              <CardContent className="pb-2">
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {service.description || "Sem descrição"}
                </p>
              </CardContent>
              <div className="flex items-center justify-end gap-2 p-4 pt-0">
                <Button variant="ghost" size="icon" onClick={() => openEdit(service)}>
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteId(service.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar serviço" : "Novo serviço"}</DialogTitle>
            <DialogDescription>
              Preencha os dados do serviço. O valor será usado para gerar o QR Code Pix.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Alongamento em fibra"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Ex: Alongamento com tips de fibra de vidro..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Valor (R$)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="0,00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duração (min)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  value={form.duration_minutes}
                  onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                  placeholder="60"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="image_url">URL da imagem</Label>
              <Input
                id="image_url"
                type="url"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sort_order">Ordem</Label>
                <Input
                  id="sort_order"
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch
                  id="active"
                  checked={form.active}
                  onCheckedChange={(checked) => setForm({ ...form, active: checked })}
                />
                <Label htmlFor="active" className="cursor-pointer">
                  Ativo
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                <X className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remover serviço?</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. O serviço será removido permanentemente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingsManager() {
  const { data: settings, refetch, isLoading } = useQuery({
    queryKey: ["store-settings"],
    queryFn: () => getStoreSettings(),
  });

  const [form, setForm] = useState({
    store_name: "Isa Nails",
    pix_key: "",
    pix_key_type: "cpf",
    pix_merchant_name: "",
    pix_merchant_city: "São Paulo",
    pix_txid: "ISANAILS",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        store_name: settings.store_name || "Isa Nails",
        pix_key: settings.pix_key || "",
        pix_key_type: settings.pix_key_type || "cpf",
        pix_merchant_name: settings.pix_merchant_name || "",
        pix_merchant_city: settings.pix_merchant_city || "São Paulo",
        pix_txid: settings.pix_txid || "ISANAILS",
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await updateStoreSettings({ data: form });
      toast.success("Configurações salvas com sucesso!");
      refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar configurações.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className="border-border/60 bg-card shadow-elegant">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Settings className="h-5 w-5 text-primary" />
          Configurações da loja
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="store_name">Nome da loja</Label>
            <Input
              id="store_name"
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pix_key">Chave Pix</Label>
            <Input
              id="pix_key"
              value={form.pix_key}
              onChange={(e) => setForm({ ...form, pix_key: e.target.value })}
              placeholder="Ex: seu CPF, e-mail ou chave aleatória"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pix_key_type">Tipo da chave Pix</Label>
            <Select
              value={form.pix_key_type}
              onValueChange={(value) => setForm({ ...form, pix_key_type: value })}
            >
              <SelectTrigger id="pix_key_type">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cpf">CPF</SelectItem>
                <SelectItem value="cnpj">CNPJ</SelectItem>
                <SelectItem value="email">E-mail</SelectItem>
                <SelectItem value="phone">Celular</SelectItem>
                <SelectItem value="random">Chave aleatória</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="pix_merchant_name">Nome do recebedor</Label>
              <Input
                id="pix_merchant_name"
                value={form.pix_merchant_name}
                onChange={(e) => setForm({ ...form, pix_merchant_name: e.target.value })}
                placeholder="Isa Nails"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pix_merchant_city">Cidade</Label>
              <Input
                id="pix_merchant_city"
                value={form.pix_merchant_city}
                onChange={(e) => setForm({ ...form, pix_merchant_city: e.target.value })}
                placeholder="São Paulo"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pix_txid">Identificador da transação (TXID)</Label>
            <Input
              id="pix_txid"
              value={form.pix_txid}
              onChange={(e) => setForm({ ...form, pix_txid: e.target.value })}
              placeholder="ISANAILS"
            />
            <p className="text-xs text-muted-foreground">
              Código que identifica o pagamento no extrato. Máximo 25 caracteres.
            </p>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Check className="mr-2 h-4 w-4" />
            )}
            Salvar configurações
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
