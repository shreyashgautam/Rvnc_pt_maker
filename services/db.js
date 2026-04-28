const { createClient } = require("@supabase/supabase-js");

let supabaseClient = null;

function getRequiredEnv(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing ${name} in .env.`);
  }

  return value;
}

function validateSupabaseUrl(url) {
  let parsedUrl;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(
      "SUPABASE_URL is invalid. It must look like https://your-project-id.supabase.co"
    );
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error(
      "SUPABASE_URL is invalid. It must start with http:// or https://"
    );
  }

  return parsedUrl.toString().replace(/\/$/, "");
}

function getSupabaseKeyType(key) {
  if (key.startsWith("sb_publishable_")) {
    return "publishable";
  }

  if (key.startsWith("sb_secret_")) {
    return "secret";
  }

  if (key.startsWith("eyJ")) {
    return "legacy-jwt";
  }

  return "unknown";
}

function getSupabase() {
  if (supabaseClient) {
    return supabaseClient;
  }

  const supabaseUrl = validateSupabaseUrl(getRequiredEnv("SUPABASE_URL"));
  const supabaseKey = getRequiredEnv("SUPABASE_KEY");
  const keyType = getSupabaseKeyType(supabaseKey);

  if (keyType === "publishable") {
    console.warn(
      "SUPABASE_KEY is a publishable key. Inserts may fail with RLS. Use an sb_secret_... or service_role key for this bot."
    );
  } else {
    console.log(`Supabase key detected: ${keyType}`);
  }

  supabaseClient = createClient(supabaseUrl, supabaseKey);
  return supabaseClient;
}

async function saveSubmission(payload) {
  const { data, error } = await getSupabase()
    .from("submissions")
    .insert({
      ...payload,
      verified: false,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

module.exports = {
  getSupabase,
  saveSubmission,
};
