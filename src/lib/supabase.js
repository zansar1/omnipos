import { createClient } from '@supabase/supabase-js';

// REPLACE THESE WITH YOUR ACTUAL KEYS FROM SUPABASE DASHBOARD
const supabaseUrl = 'https://ysfhxsgcovfbqmctanun.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzZmh4c2djb3ZmYnFtY3RhbnVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxNjA4NjMsImV4cCI6MjA4MzczNjg2M30.VkhS0k9dZx91uf69YT_nr9lEAZz1bZ1oYf2T1QHO_v8';

export const supabase = createClient(supabaseUrl, supabaseKey);