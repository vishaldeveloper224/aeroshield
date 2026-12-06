import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://luxumwujuzpbzrplsujb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1eHVtd3VqdXpwYnpycGxzdWpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2MjYzMDYsImV4cCI6MjEwMDIwMjMwNn0.BmBH6PexHr-5aNa2AZOpBSwikMVkbUPMd7gXX4n1IhQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
