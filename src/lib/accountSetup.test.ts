import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryBuilder } from '../test/supabaseMock'

vi.mock('./supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
    auth: { signInWithOtp: vi.fn(), verifyOtp: vi.fn(), getUser: vi.fn(), signOut: vi.fn() },
  },
}))

import { supabase } from './supabase'
import { claimAccount, createAccount, endPendingSession, sendEmailCode, verifyEmailCode } from './accountSetup'

const login = { id: 'auth-1', email: 'Bob@Example.com' }

function mockFrom(result: Parameters<typeof createQueryBuilder>[0]) {
  const builder = createQueryBuilder(result)
  vi.mocked(supabase.from).mockReturnValue(builder as never)
  return builder
}

beforeEach(() => {
  vi.mocked(supabase.from).mockReset()
  vi.mocked(supabase.rpc).mockReset()
  vi.mocked(supabase.auth.signInWithOtp).mockReset().mockResolvedValue({ data: {}, error: null } as never)
  vi.mocked(supabase.auth.verifyOtp).mockReset().mockResolvedValue({ data: {}, error: null } as never)
  vi.mocked(supabase.auth.getUser).mockReset().mockResolvedValue({ data: { user: login }, error: null } as never)
  vi.mocked(supabase.auth.signOut).mockReset().mockResolvedValue({ error: null } as never)
})

describe('sendEmailCode', () => {
  it('emails a code to the normalized address, creating the login if needed', async () => {
    await sendEmailCode(' Bob@Example.com ')
    expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({ email: 'bob@example.com', options: { shouldCreateUser: true } })
  })

  it('reports a friendly error when the code cannot be sent', async () => {
    vi.mocked(supabase.auth.signInWithOtp).mockResolvedValue({ data: {}, error: new Error('rate limited') } as never)
    await expect(sendEmailCode('bob@example.com')).rejects.toThrow('We couldn’t send a code to that email. Try again in a minute.')
  })
})

describe('verifyEmailCode', () => {
  it('checks the code for the normalized address', async () => {
    await verifyEmailCode('Bob@Example.com', ' 123456 ')
    expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({ email: 'bob@example.com', token: '123456', type: 'email' })
  })

  it('reports a wrong code', async () => {
    vi.mocked(supabase.auth.verifyOtp).mockResolvedValue({ data: {}, error: new Error('expired') } as never)
    await expect(verifyEmailCode('bob@example.com', '000000')).rejects.toThrow('That code didn’t work.')
  })
})

describe('createAccount', () => {
  it('creates the account for the confirmed login without reading it back', async () => {
    const builder = mockFrom({ data: null, error: null })

    const account = await createAccount(' bob ')

    expect(supabase.rpc).not.toHaveBeenCalled()
    expect(account).toMatchObject({ email: 'bob@example.com', username: 'bob' })
    expect(builder.insert).toHaveBeenCalledWith({ id: account.id, email: 'bob@example.com', username: 'bob', auth_user_id: 'auth-1' })
    expect(builder.select).not.toHaveBeenCalled()
  })

  it('refuses without a confirmed login', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: null }, error: null } as never)
    await expect(createAccount('bob')).rejects.toThrow('Confirm your email again')
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('explains a taken username or email', async () => {
    mockFrom({ error: { code: '23505', message: 'duplicate key value violates unique constraint "users_username_key"' } })
    await expect(createAccount('bob')).rejects.toThrow('That username is taken. Try another.')
    mockFrom({ error: { code: '23505', message: 'duplicate key value violates unique constraint "users_email_lower_key"' } })
    await expect(createAccount('bob')).rejects.toThrow('An account with that email already exists.')
  })

  it('passes on any other insert error', async () => {
    mockFrom({ error: { code: '42501', message: 'new row violates row-level security policy' } })
    await expect(createAccount('bob')).rejects.toThrow('new row violates row-level security policy')
  })
})

describe('claimAccount', () => {
  it('links the login to the account with the same email and returns it', async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: 'u1', error: null } as never)
    const builder = mockFrom({ data: { id: 'u1', username: 'bob', created_at: 'x' }, error: null })
    expect(await claimAccount()).toEqual({ id: 'u1', username: 'bob', created_at: 'x', email: login.email })
    expect(builder.select).toHaveBeenCalledWith('id, username, created_at')
    expect(supabase.rpc).toHaveBeenCalledWith('claim_account_by_email')
    expect(builder.eq).toHaveBeenCalledWith('id', 'u1')
  })

  it('claims an account even when the login\'s email cannot be read', async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: 'u1', error: null } as never)
    vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: null }, error: null } as never)
    mockFrom({ data: { id: 'u1', username: 'bob', created_at: 'x' }, error: null })
    expect((await claimAccount()).email).toBe('')
  })

  it('reports an email that matches no account', async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: null } as never)
    await expect(claimAccount()).rejects.toThrow('We couldn’t match that email to an account.')
  })

  it('reports an account that cannot be read', async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: 'u1', error: null } as never)
    mockFrom({ data: null, error: { message: 'denied' } })
    await expect(claimAccount()).rejects.toThrow('We couldn’t load your account. Try again.')
  })
})

describe('endPendingSession', () => {
  it('signs the half-finished login out', async () => {
    await endPendingSession()
    expect(supabase.auth.signOut).toHaveBeenCalled()
  })

  it('never throws', async () => {
    vi.mocked(supabase.auth.signOut).mockRejectedValue(new Error('offline'))
    await expect(endPendingSession()).resolves.toBeUndefined()
  })
})
