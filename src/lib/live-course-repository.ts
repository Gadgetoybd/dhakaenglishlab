import { getSupabaseServerClient } from "@/lib/supabase-server";
import type { LiveCourse } from "@/lib/types";
import { unstable_cache } from "next/cache";
import { cache } from "react";

/** Call `revalidateTag` after admin mutates live courses (see api/admin/live-courses). */
export const PUBLISHED_LIVE_COURSES_CACHE_TAG = "published-live-courses";

const SELECT = `
  id,
  created_at,
  updated_at,
  title,
  description,
  schedule_summary,
  price_bdt,
  meeting_link,
  sort_order,
  is_published,
  accepting_admissions
`;

function mapLiveCourse(row: Record<string, unknown>): LiveCourse {
  return {
    id: Number(row.id),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    title: String(row.title),
    description: row.description != null ? String(row.description) : "",
    schedule_summary: row.schedule_summary != null ? String(row.schedule_summary) : "",
    price_bdt: Number(row.price_bdt),
    meeting_link: row.meeting_link != null ? String(row.meeting_link) : "",
    sort_order: Number(row.sort_order ?? 0),
    is_published: Boolean(row.is_published),
    accepting_admissions: Boolean(row.accepting_admissions),
  };
}

async function loadPublishedLiveCoursesOnce(): Promise<LiveCourse[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("live_courses")
    .select(SELECT)
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });

  if (error) throw new Error(error.message || "Failed to load live courses.");
  return (data ?? []).map((row) => mapLiveCourse(row as Record<string, unknown>));
}

const listPublishedLiveCoursesCrossRequest = unstable_cache(loadPublishedLiveCoursesOnce, ["published-live-courses-v1"], {
  revalidate: 60,
  tags: [PUBLISHED_LIVE_COURSES_CACHE_TAG],
});

/** Public home page list; cached in production to cut duplicate Supabase work on navigation. */
export const listPublishedLiveCourses = cache(async (): Promise<LiveCourse[]> => {
  if (process.env.NODE_ENV === "development") {
    return loadPublishedLiveCoursesOnce();
  }
  return listPublishedLiveCoursesCrossRequest();
});

export async function listAllLiveCourses(): Promise<LiveCourse[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("live_courses")
    .select(SELECT)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });

  if (error) throw new Error(error.message || "Failed to load live courses.");
  return (data ?? []).map((row) => mapLiveCourse(row as Record<string, unknown>));
}

export async function getLiveCourseById(id: number): Promise<LiveCourse | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.from("live_courses").select(SELECT).eq("id", id).maybeSingle();

  if (error) throw new Error(error.message || "Failed to load live course.");
  if (!data) return null;
  return mapLiveCourse(data as Record<string, unknown>);
}

export type LiveCourseUpsertInput = {
  title: string;
  description: string;
  schedule_summary: string;
  price_bdt: number;
  meeting_link: string;
  sort_order: number;
  is_published: boolean;
  accepting_admissions: boolean;
};

export async function createLiveCourse(input: LiveCourseUpsertInput): Promise<LiveCourse> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("live_courses")
    .insert({
      title: input.title.trim(),
      description: input.description.trim(),
      schedule_summary: input.schedule_summary.trim(),
      price_bdt: input.price_bdt,
      meeting_link: input.meeting_link.trim(),
      sort_order: input.sort_order,
      is_published: input.is_published,
      accepting_admissions: input.accepting_admissions,
    })
    .select(SELECT)
    .single();

  if (error || !data) throw new Error(error?.message || "Failed to create live course.");
  return mapLiveCourse(data as Record<string, unknown>);
}

export async function updateLiveCourse(id: number, input: Partial<LiveCourseUpsertInput>): Promise<LiveCourse> {
  if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid live course id.");

  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.description !== undefined) patch.description = input.description.trim();
  if (input.schedule_summary !== undefined) patch.schedule_summary = input.schedule_summary.trim();
  if (input.price_bdt !== undefined) patch.price_bdt = input.price_bdt;
  if (input.meeting_link !== undefined) patch.meeting_link = input.meeting_link.trim();
  if (input.sort_order !== undefined) patch.sort_order = input.sort_order;
  if (input.is_published !== undefined) patch.is_published = input.is_published;
  if (input.accepting_admissions !== undefined) patch.accepting_admissions = input.accepting_admissions;

  if (Object.keys(patch).length === 0) {
    const existing = await getLiveCourseById(id);
    if (!existing) throw new Error("Live course not found.");
    return existing;
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("live_courses")
    .update(patch)
    .eq("id", id)
    .select(SELECT)
    .single();

  if (error || !data) throw new Error(error?.message || "Failed to update live course.");
  return mapLiveCourse(data as Record<string, unknown>);
}

export async function deleteLiveCourse(id: number): Promise<void> {
  if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid live course id.");
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("live_courses").delete().eq("id", id);
  if (error) throw new Error(error.message || "Failed to delete live course.");
}
