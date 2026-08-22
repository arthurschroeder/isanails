-- Atualiza políticas de services: apenas admins podem gerenciar
DROP POLICY IF EXISTS "Authenticated users can manage all services" ON public.services;
DROP POLICY IF EXISTS "Authenticated users can view all services" ON public.services;

CREATE POLICY "Admins can manage all services"
  ON public.services
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all services"
  ON public.services
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Atualiza políticas de store_settings: apenas admins podem gerenciar
DROP POLICY IF EXISTS "Authenticated users can update store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Authenticated users can view all store settings" ON public.store_settings;

CREATE POLICY "Admins can update store settings"
  ON public.store_settings
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view all store settings"
  ON public.store_settings
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
