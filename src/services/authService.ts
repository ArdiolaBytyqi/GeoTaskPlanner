import { supabase } from './supabaseClient';
import { User, SignupPayload } from '../models/User';

function toAppUser(supabaseUser: any, profile?: any): User {
  return {
    id: supabaseUser.id,
    email: supabaseUser.email,
    username: profile?.username ?? supabaseUser.email,
    displayName: profile?.display_name ?? profile?.username,
    isEmailVerified: supabaseUser.email_confirmed_at != null,
    createdAt: supabaseUser.created_at,
  };
}

export async function registerAccount(payload: SignupPayload): Promise<User> {
  if (payload.password !== payload.confirmPassword) {
    throw new Error('Passwords do not match.');
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
    options: {
      data: { username: payload.username.trim() }
    }
  });

  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Signup failed.');

  return toAppUser(data.user);
}

export async function authenticateAccount(identifier: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: identifier.trim().toLowerCase(),
    password,
  });

  if (error) throw new Error('Invalid email or password.');
  if (!data.user) throw new Error('Login failed.');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  return toAppUser(data.user, profile);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return toAppUser(user, profile);
}