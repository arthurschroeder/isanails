CREATE TABLE public.services (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    price numeric(10, 2) NOT NULL,
    duration_minutes integer,
    image_url text,
    active boolean NOT NULL DEFAULT true,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.services TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anonymous users can view active services"
    ON public.services
    FOR SELECT
    TO anon
    USING (active = true);

CREATE POLICY "Authenticated users can view all services"
    ON public.services
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can manage all services"
    ON public.services
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE TABLE public.store_settings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_name text NOT NULL DEFAULT 'Isa Nails',
    pix_key text,
    pix_key_type text DEFAULT 'cpf',
    pix_merchant_name text,
    pix_merchant_city text DEFAULT 'São Paulo',
    pix_txid text DEFAULT 'ISANAILS',
    active boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.store_settings TO anon;
GRANT SELECT, UPDATE ON public.store_settings TO authenticated;
GRANT ALL ON public.store_settings TO service_role;

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anonymous users can view active store settings"
    ON public.store_settings
    FOR SELECT
    TO anon
    USING (active = true);

CREATE POLICY "Authenticated users can view all store settings"
    ON public.store_settings
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Authenticated users can update store settings"
    ON public.store_settings
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_services_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_store_settings_updated_at
    BEFORE UPDATE ON public.store_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.store_settings (store_name, pix_key_type, pix_merchant_name, pix_merchant_city, pix_txid)
VALUES ('Isa Nails', 'cpf', 'Isa Nails', 'São Paulo', 'ISANAILS');