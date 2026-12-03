import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const sessao = { user: { id: 'u1' } };

describe('AuthProvider.signOut', () => {
  it('limpa a sessão e o perfil mesmo se o Supabase falhar', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: sessao }, error: null } as never);
    vi.mocked(supabase.from).mockReturnValue({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'u1', perfil: 'admin', ativo: true }, error: null }) }) }),
    } as never);
    vi.mocked(supabase.auth.signOut).mockRejectedValueOnce(new Error('sem rede'));

    const { result } = renderHook(() => useAuth(), { wrapper: ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider> });
    await waitFor(() => expect(result.current.perfil).not.toBeNull());

    await act(async () => { await expect(result.current.signOut()).rejects.toThrow('sem rede'); });
    expect(result.current.session).toBeNull();
    expect(result.current.perfil).toBeNull();
  });
});
