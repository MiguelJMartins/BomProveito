import { createClient } from "@supabase/supabase-js";

// The project address and the *publishable* key are meant to be public: they sit in the
// website's code for every visitor. What protects the list is the database's own rules
// (see setup.sql): anyone can read it, only the owner's signed-in email can change it.
const SUPABASE_URL = "https://bpknrazrygvjvunfewiv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable__zSQaPPb91fQF19WBWhtuQ_l_OU1bpt";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
