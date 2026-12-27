"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ChurchActionState = { error?: string; success?: string };

const uuidPattern = /^[0-9a-f-]{36}$/i;

async function getAuthorizedUser(permission: string) {
	const supabase = await createSupabaseServerClient();
	if (!supabase) return { supabase: null, userId: null, error: "Supabase is not configured." };
	const { data: { user } } = await supabase.auth.getUser();
	if (!user) return { supabase: null, userId: null, error: "Sign in to continue." };
	const { data: allowed, error } = await supabase.rpc("has_permission", { uid: user.id, permission_key: permission });
	if (error || allowed !== true) return { supabase: null, userId: null, error: "You do not have permission to do this." };
	return { supabase, userId: user.id, error: null };
}

async function getMemberAccess() {
	const supabase = await createSupabaseServerClient();
	if (!supabase) return { supabase: null, userId: null, memberId: null, error: "Supabase is not configured." };
	const { data: { user } } = await supabase.auth.getUser();
	if (!user) return { supabase: null, userId: null, memberId: null, error: "Sign in to continue." };
	const { data: member } = await supabase.from("members").select("id").eq("profile_id", user.id).maybeSingle();
	if (!member) return { supabase: null, userId: null, memberId: null, error: "An active member account is required." };
	return { supabase, userId: user.id, memberId: member.id, error: null };
}

function amountToMinor(value: FormDataEntryValue | null) {
	const raw = String(value ?? "").trim();
	if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
	const amount = Math.round(Number(raw) * 100);
	return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function revalidateChurchLife() {
	for (const path of ["/church-life", "/community", "/home", "/notifications", "/admin"]) revalidatePath(path);
	revalidatePath("/community/[section]", "page");
}

async function notifyCommunityMembers(
	supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
	permission: "events.manage" | "giving.manage" | "volunteers.manage" | "facilities.manage",
	title: string,
	body: string,
	targetMemberId?: string,
) {
	const { error } = await supabase.rpc("send_community_notification", {
		notification_title: title,
		notification_body: body,
		permission_key: permission,
		target_member_id: targetMemberId ?? null,
	});
	return error?.message ?? null;
}

export async function createChurchEventAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("events.manage");
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const title = String(formData.get("title") ?? "").trim();
	const startsAt = new Date(String(formData.get("starts_at") ?? ""));
	const endsAt = new Date(String(formData.get("ends_at") ?? ""));
	const capacityRaw = String(formData.get("capacity") ?? "").trim();
	const capacity = capacityRaw ? Number(capacityRaw) : null;
	const eventType = String(formData.get("event_type") ?? "service");
	if (!title || title.length > 160 || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt || (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) || !["service", "meeting", "community", "other"].includes(eventType)) {
		return { error: "Enter a title, valid start and end times, and a positive capacity if limited." };
	}
	const status = String(formData.get("status") ?? "published") === "draft" ? "draft" : "published";
	const { error } = await access.supabase.from("church_events").insert({
		title,
		description: String(formData.get("description") ?? "").trim().slice(0, 2000),
		event_type: eventType,
		starts_at: startsAt.toISOString(),
		ends_at: endsAt.toISOString(),
		location: String(formData.get("location") ?? "").trim().slice(0, 160),
		capacity,
		registration_required: formData.get("registration_required") === "on",
		status,
		created_by: access.userId,
	});
	if (error) return { error: error.message };
	const notificationError = status === "published"
		? await notifyCommunityMembers(access.supabase, "events.manage", "New community event", `${title} is scheduled for ${startsAt.toLocaleString()}.`)
		: null;
	revalidateChurchLife();
	return { success: notificationError ? `Church event saved, but its notification could not be queued: ${notificationError}` : "Church event saved and members notified." };
}

export async function registerForEventAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const eventId = String(formData.get("event_id") ?? "");
	if (!uuidPattern.test(eventId)) return { error: "Choose a valid event." };
	const { error } = await access.supabase.rpc("register_for_church_event", { target_event_id: eventId });
	if (error) return { error: error.message.includes("duplicate") ? "You are already registered for this event." : error.message };
	revalidateChurchLife();
	return { success: "You are registered for this event." };
}

export async function recordEventAttendanceAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("events.manage");
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const eventId = String(formData.get("event_id") ?? "");
	const memberId = String(formData.get("member_id") ?? "");
	if (!uuidPattern.test(eventId) || !uuidPattern.test(memberId)) return { error: "Choose a valid event and member." };
	const { error } = await access.supabase.from("event_attendance").upsert({ event_id: eventId, member_id: memberId, recorded_by: access.userId }, { onConflict: "event_id,member_id" });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Attendance recorded." };
}

export async function createGivingFundAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("giving.manage");
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const name = String(formData.get("name") ?? "").trim();
	if (!name || name.length > 100) return { error: "Enter a fund name up to 100 characters." };
	const { error } = await access.supabase.from("giving_funds").insert({ name, description: String(formData.get("description") ?? "").trim().slice(0, 500) });
	if (error) return { error: error.code === "23505" ? "A fund with that name already exists." : error.message };
	const notificationError = await notifyCommunityMembers(access.supabase, "giving.manage", "New giving fund", `${name} is now available in the community finance page.`);
	revalidateChurchLife();
	return { success: notificationError ? `Giving fund created, but its notification could not be queued: ${notificationError}` : "Giving fund created and members notified." };
}

export async function createGivingPledgeAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase || !access.memberId) return { error: access.error ?? "Unable to connect." };
	const fundId = String(formData.get("fund_id") ?? "");
	const amount = amountToMinor(formData.get("amount"));
	const frequency = String(formData.get("frequency") ?? "once");
	const dueOn = String(formData.get("due_on") ?? "").trim() || null;
	if (!uuidPattern.test(fundId) || amount === null || !["once", "weekly", "monthly", "annually"].includes(frequency) || (dueOn && !/^\d{4}-\d{2}-\d{2}$/.test(dueOn))) return { error: "Choose a fund, valid amount, frequency, and optional due date." };
	const { error } = await access.supabase.from("giving_pledges").insert({ member_id: access.memberId, fund_id: fundId, amount, frequency, due_on: dueOn });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Your pledge was saved." };
}

export async function recordGivingAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("giving.manage");
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const memberId = String(formData.get("member_id") ?? "");
	const fundId = String(formData.get("fund_id") ?? "");
	const amount = amountToMinor(formData.get("amount"));
	const method = String(formData.get("method") ?? "cash");
	if (!uuidPattern.test(memberId) || !uuidPattern.test(fundId) || amount === null || !["cash", "mobile_money", "bank", "gateway"].includes(method)) return { error: "Choose a member, fund, valid amount, and payment method." };
	const { error } = await access.supabase.from("giving_records").insert({ member_id: memberId, fund_id: fundId, amount, method, reference: String(formData.get("reference") ?? "").trim().slice(0, 120) || null, recorded_by: access.userId });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Giving record saved." };
}

export async function createMinistryAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("volunteers.manage");
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const name = String(formData.get("name") ?? "").trim();
	if (!name || name.length > 100) return { error: "Enter a ministry name up to 100 characters." };
	const { error } = await access.supabase.from("volunteer_ministries").insert({ name, description: String(formData.get("description") ?? "").trim().slice(0, 500) });
	if (error) return { error: error.code === "23505" ? "That ministry already exists." : error.message };
	const notificationError = await notifyCommunityMembers(access.supabase, "volunteers.manage", "New volunteer ministry", `${name} is now available in the community page.`);
	revalidateChurchLife();
	return { success: notificationError ? `Ministry created, but its notification could not be queued: ${notificationError}` : "Ministry created and members notified." };
}

export async function submitVolunteerAvailabilityAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase || !access.memberId) return { error: access.error ?? "Unable to connect." };
	const ministryId = String(formData.get("ministry_id") ?? "");
	const availableFrom = String(formData.get("available_from") ?? "");
	const availableTo = String(formData.get("available_to") ?? "").trim() || null;
	if (!uuidPattern.test(ministryId) || !/^\d{4}-\d{2}-\d{2}$/.test(availableFrom) || (availableTo && (!/^\d{4}-\d{2}-\d{2}$/.test(availableTo) || availableTo < availableFrom))) return { error: "Choose a ministry and valid availability dates." };
	const { error } = await access.supabase.from("volunteer_availability").insert({ member_id: access.memberId, ministry_id: ministryId, available_from: availableFrom, available_to: availableTo, notes: String(formData.get("notes") ?? "").trim().slice(0, 500) });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Your availability was shared with the volunteer team." };
}

export async function assignVolunteerAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("volunteers.manage");
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const memberId = String(formData.get("member_id") ?? "");
	const ministryId = String(formData.get("ministry_id") ?? "");
	const eventId = String(formData.get("event_id") ?? "").trim() || null;
	const role = String(formData.get("role") ?? "").trim();
	const startsAt = new Date(String(formData.get("starts_at") ?? ""));
	if (!uuidPattern.test(memberId) || !uuidPattern.test(ministryId) || (eventId && !uuidPattern.test(eventId)) || !role || role.length > 120 || Number.isNaN(startsAt.getTime())) return { error: "Choose a member and ministry, and enter a role and start time." };
	const { error } = await access.supabase.from("volunteer_assignments").insert({ member_id: memberId, ministry_id: ministryId, event_id: eventId, role, starts_at: startsAt.toISOString(), assigned_by: access.userId });
	if (error) return { error: error.message };
	const { data: ministry } = await access.supabase.from("volunteer_ministries").select("name").eq("id", ministryId).maybeSingle();
	const notificationError = await notifyCommunityMembers(access.supabase, "volunteers.manage", "Volunteer assignment", `You have been assigned as ${role} for ${ministry?.name ?? "a ministry"} starting ${startsAt.toLocaleString()}.`, memberId);
	revalidateChurchLife();
	return { success: notificationError ? `Volunteer assignment saved, but its notification could not be queued: ${notificationError}` : "Volunteer assignment saved and the member was notified." };
}

export async function submitCareRequestAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase || !access.memberId) return { error: access.error ?? "Unable to connect." };
	const summary = String(formData.get("summary") ?? "").trim();
	const category = String(formData.get("category") ?? "prayer");
	const preferredContact = String(formData.get("preferred_contact") ?? "phone");
	if (!summary || summary.length > 2000 || !["prayer", "pastoral_visit", "counselling", "practical_support", "other"].includes(category) || !["phone", "email", "in_person"].includes(preferredContact)) return { error: "Choose a request type and contact preference, then add a short note." };
	const { error } = await access.supabase.from("care_requests").insert({ member_id: access.memberId, summary, category, preferred_contact: preferredContact });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Your private care request was sent to the pastoral care team." };
}

export async function updateCareRequestAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("care.manage");
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const requestId = String(formData.get("request_id") ?? "");
	const status = String(formData.get("status") ?? "");
	const assignedTo = String(formData.get("assigned_to") ?? "").trim() || null;
	if (!uuidPattern.test(requestId) || !["new", "in_progress", "follow_up", "closed"].includes(status) || (assignedTo && !uuidPattern.test(assignedTo))) return { error: "Choose a valid care status and assignee." };
	const { error } = await access.supabase.from("care_requests").update({ status, assigned_to: assignedTo, updated_at: new Date().toISOString() }).eq("id", requestId);
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Care request updated." };
}

export async function addCareNoteAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("care.manage");
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const requestId = String(formData.get("request_id") ?? "");
	const note = String(formData.get("note") ?? "").trim();
	if (!uuidPattern.test(requestId) || !note || note.length > 4000) return { error: "Enter a note of up to 4,000 characters." };
	const { error } = await access.supabase.from("care_notes").insert({ request_id: requestId, note, author_id: access.userId });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Confidential note added." };
}

export async function createChurchRoomAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("facilities.manage");
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const name = String(formData.get("name") ?? "").trim();
	const capacityRaw = String(formData.get("capacity") ?? "").trim();
	const capacity = capacityRaw ? Number(capacityRaw) : null;
	if (!name || name.length > 100 || (capacity !== null && (!Number.isInteger(capacity) || capacity < 1))) return { error: "Enter a room name and optional positive capacity." };
	const { error } = await access.supabase.from("church_rooms").insert({ name, location: String(formData.get("location") ?? "").trim().slice(0, 160), capacity });
	if (error) return { error: error.code === "23505" ? "That room already exists." : error.message };
	const notificationError = await notifyCommunityMembers(access.supabase, "facilities.manage", "New community room", `${name} is now listed for community room bookings.`);
	revalidateChurchLife();
	return { success: notificationError ? `Room created, but its notification could not be queued: ${notificationError}` : "Room created and members notified." };
}

export async function requestRoomBookingAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const roomId = String(formData.get("room_id") ?? "");
	const startsAt = new Date(String(formData.get("starts_at") ?? ""));
	const endsAt = new Date(String(formData.get("ends_at") ?? ""));
	const purpose = String(formData.get("purpose") ?? "").trim();
	if (!uuidPattern.test(roomId) || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt || !purpose || purpose.length > 500) return { error: "Choose a room, valid time range, and booking purpose." };
	const { error } = await access.supabase.rpc("request_church_room_booking", { target_room_id: roomId, requested_start: startsAt.toISOString(), requested_end: endsAt.toISOString(), booking_purpose: purpose });
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Your room request was sent for approval." };
}

export async function reviewRoomBookingAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("facilities.manage");
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const bookingId = String(formData.get("booking_id") ?? "");
	const status = String(formData.get("status") ?? "");
	if (!uuidPattern.test(bookingId) || !["approved", "declined"].includes(status)) return { error: "Choose a booking and a valid decision." };
	const { data: booking } = await access.supabase.from("room_bookings").select("requested_by, church_rooms(name)").eq("id", bookingId).maybeSingle();
	const { error } = await access.supabase.rpc("review_church_room_booking", { target_booking_id: bookingId, decision: status });
	if (error) return { error: error.message };
	const room = Array.isArray(booking?.church_rooms) ? booking.church_rooms[0] : booking?.church_rooms;
	const { data: bookingMember } = booking?.requested_by
		? await access.supabase.from("members").select("id").eq("profile_id", booking.requested_by).maybeSingle()
		: { data: null };
	const notificationError = bookingMember?.id
		? await notifyCommunityMembers(access.supabase, "facilities.manage", "Room booking update", `Your request to book ${room?.name ?? "a room"} was ${status}.`, bookingMember.id)
		: "Could not find the member for this booking.";
	revalidateChurchLife();
	return { success: notificationError ? `Room booking ${status}, but its notification could not be queued: ${notificationError}` : `Room booking ${status} and the member was notified.` };
}

export async function saveMemberPreferencesAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const { error } = await access.supabase.from("member_preferences").upsert({
		profile_id: access.userId,
		directory_visible: formData.get("directory_visible") === "on",
		household_visible: formData.get("household_visible") === "on",
		in_app_notifications: formData.get("in_app_notifications") === "on",
		email_notifications: formData.get("email_notifications") === "on",
		sms_notifications: formData.get("sms_notifications") === "on",
		whatsapp_notifications: formData.get("whatsapp_notifications") === "on",
		updated_at: new Date().toISOString(),
	});
	if (error) return { error: error.message };
	revalidateChurchLife();
	return { success: "Your privacy and notification preferences were saved." };
}

export async function bulkApproveMembersAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getAuthorizedUser("members.bulk");
	if (access.error || !access.supabase) return { error: access.error ?? "Unable to connect." };
	const memberIds = formData.getAll("member_id").map(String).filter((value) => uuidPattern.test(value));
	if (!memberIds.length || memberIds.length > 100) return { error: "Select between 1 and 100 pending members." };
	const { data, error } = await access.supabase.rpc("bulk_approve_members", { target_member_ids: memberIds });
	if (error) return { error: error.message };
	revalidatePath("/members");
	revalidatePath("/admin/members");
	revalidatePath("/");
	return { success: `${Number(data ?? 0)} member accounts approved.` };
}

export async function saveFormDraftAction(_state: ChurchActionState, formData: FormData): Promise<ChurchActionState> {
	const access = await getMemberAccess();
	if (access.error || !access.supabase || !access.userId) return { error: access.error ?? "Unable to connect." };
	const formKey = String(formData.get("form_key") ?? "").trim();
	if (!/^[a-z0-9_-]{1,80}$/i.test(formKey)) return { error: "Choose a valid form draft." };
	const entries: Record<string, string> = {};
	for (const [key, value] of formData.entries()) {
		if (key !== "form_key" && typeof value === "string" && key.length < 80 && value.length < 4001) entries[key] = value;
	}
	const { error } = await access.supabase.from("form_drafts").upsert({ owner_id: access.userId, form_key: formKey, data: entries, updated_at: new Date().toISOString() }, { onConflict: "owner_id,form_key" });
	if (error) return { error: error.message };
	return { success: "Draft saved to your account." };
}
