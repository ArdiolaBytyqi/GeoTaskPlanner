import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL='https://tdifijqfewmdvejzajgw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRkaWZpanFmZXdtZHZlanphamd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMDg2MTksImV4cCI6MjA5NjU4NDYxOX0.uRfKOfNlhPhgegiL2XuCLjHcNZAxAWD9MHJHeg26x8s';       

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});