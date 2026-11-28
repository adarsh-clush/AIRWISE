# Database Schema & Security (Supabase PostgreSQL)

Migration file: `supabase/migrations/202611260001_initial_schema.sql`

## Tables
- `profiles`, `households`, `household_members`, `saved_locations`
- `air_observations`, `air_forecasts` (server/service-role writes only)
- `daily_plans`, `recommendations`, `action_logs`
- `rooms`, `purifier_profiles`, `impact_estimates`
- `chat_sessions`, `chat_messages`, `user_feedback`

## Row Level Security (RLS)
- All 15 tables have `ENABLE ROW LEVEL SECURITY`.
- Personal tables enforce ownership via `auth.uid() = owner_id` / `auth.uid() = user_id` or join checks back to `households` / `daily_plans` / `rooms` / `chat_sessions`.
- `air_observations` and `air_forecasts` only define `SELECT` policies for users; no `INSERT`, `UPDATE`, or `DELETE` policies exist for ordinary users.
