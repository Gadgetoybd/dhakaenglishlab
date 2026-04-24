import { getSupabaseServerClient } from "@/lib/supabase-server";
import type { NewsletterSubscriptionRecord } from "@/lib/types";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function createNewsletterSubscription(emailInput: string): Promise<NewsletterSubscriptionRecord> {
  const email = normalizeEmail(emailInput);
  if (!email || !email.includes("@")) {
    throw new Error("Valid email is required.");
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("newsletter_subscriptions")
    .insert({ email })
    .select("id,email,created_at")
    .single<NewsletterSubscriptionRecord>();

  if (error) {
    if (error.code === "23505") {
      throw new Error("This email is already subscribed.");
    }
    throw new Error(error.message || "Failed to subscribe email.");
  }
  if (!data) throw new Error("Failed to subscribe email.");
  return data;
}

export async function listNewsletterSubscriptions(): Promise<NewsletterSubscriptionRecord[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("newsletter_subscriptions")
    .select("id,email,created_at")
    .order("created_at", { ascending: false })
    .returns<NewsletterSubscriptionRecord[]>();

  if (error) {
    throw new Error(error.message || "Failed to load newsletter subscriptions.");
  }
  return data ?? [];
}
