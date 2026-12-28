import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: 'admin';
}

/**
 * Verifies that the current request has a valid Supabase Auth session
 * AND that the user has an admin profile in `public.profiles`.
 * Never trusts client-supplied role headers or claims.
 */
export async function requireAdmin(): Promise<AuthenticatedAdmin | null> {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const adminClient = createSupabaseAdminClient();
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, email, role')
    .eq('id', user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }

  return {
    id: profile.id,
    email: profile.email,
    role: 'admin',
  };
}
