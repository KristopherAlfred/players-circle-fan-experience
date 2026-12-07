create policy "Signed-in users create own events" on public.circle_events for insert to authenticated with check (created_by = auth.uid());
create policy "Creators see own events" on public.circle_events for select to authenticated using (created_by = auth.uid());
create policy "Creators edit own events" on public.circle_events for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "Creators delete own events" on public.circle_events for delete to authenticated using (created_by = auth.uid());