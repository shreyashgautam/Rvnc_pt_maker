const crypto = require("crypto");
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

async function createSubmission(payload) {
  const submission = {
    id: crypto.randomUUID(),
    ...payload,
    verified: false,
  };

  const { error } = await getSupabase()
    .from("submissions")
    .insert(submission);

  if (error) {
    throw error;
  }

  return submission;
}

async function updateSubmissionVerification(submissionId, verified) {
  const { error, data } = await getSupabase()
    .from("submissions")
    .update({ verified })
    .eq("id", submissionId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function getSubmissionById(submissionId) {
  const { data, error } = await getSupabase()
    .from("submissions")
    .select("*")
    .eq("id", submissionId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function getLatestSubmissionByTeamAndGroup(teamName, groupNumber) {
  const { data, error } = await getSupabase()
    .from("submissions")
    .select("*")
    .ilike("team_name", teamName)
    .eq("group_number", groupNumber)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function getVerifiedSubmissionsByGroup(groupId, groupNumber) {
  const { data, error } = await getSupabase()
    .from("submissions")
    .select("*")
    .eq("group_id", groupId)
    .eq("group_number", groupNumber)
    .eq("verified", true)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data || [];
}

module.exports = {
  createSubmission,
  getSubmissionById,
  getLatestSubmissionByTeamAndGroup,
  getVerifiedSubmissionsByGroup,
  getSupabase,
  updateSubmissionVerification,
};
