import { supabase } from './supabase'
import {
  RPC_ANSWER_FOLLOW_REQUEST,
  RPC_ASK_TO_FOLLOW,
  RPC_FIND_MEMBERS,
  RPC_FOLLOW_LIST,
  RPC_MEMBER_PROFILE,
  RPC_PEOPLE_I_ASKED,
  RPC_REMOVE_FOLLOWER,
  RPC_REQUESTS_TO_FOLLOW_ME,
  RPC_TAKE_BACK_FOLLOW_REQUEST,
} from './constants'
import type { FollowState, MemberCard, MemberProfile } from '../types'

/** Calls one of the server's member functions, which decide what this member may see and do. */
async function call<T>(name: string, params?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, params)
  if (error) throw error
  return data as T
}

/** Up to 20 people whose username or first name starts with what was typed. */
export async function findMembers(query: string): Promise<MemberCard[]> {
  return (await call<MemberCard[] | null>(RPC_FIND_MEMBERS, { p_query: query })) ?? []
}

/** Anyone's card, their counts, and whether I may see what they watch; null when there's no one by that username. */
export async function fetchMemberProfile(username: string): Promise<MemberProfile | null> {
  const rows = await call<MemberProfile[] | null>(RPC_MEMBER_PROFILE, { p_username: username })
  return rows?.[0] ?? null
}

/** Someone's followers or who they follow, newest first; empty when I can't see them. */
export async function fetchFollowList(memberId: string, mode: 'followers' | 'following'): Promise<MemberCard[]> {
  const rows = await call<MemberCard[] | null>(RPC_FOLLOW_LIST, {
    p_member: memberId,
    p_followers: mode === 'followers',
  })
  return rows ?? []
}

/** Follows someone open to anyone straight away, and asks everyone else. */
export async function askToFollow(memberId: string): Promise<FollowState> {
  return call<FollowState>(RPC_ASK_TO_FOLLOW, { p_member: memberId })
}

export async function takeBackFollowRequest(memberId: string): Promise<void> {
  await call(RPC_TAKE_BACK_FOLLOW_REQUEST, { p_member: memberId })
}

/** Everyone I've asked who hasn't let me in. */
export async function fetchRequestedIds(): Promise<Set<string>> {
  return new Set((await call<string[] | null>(RPC_PEOPLE_I_ASKED)) ?? [])
}

/** People waiting for my answer, newest first. */
export async function fetchFollowRequests(): Promise<MemberCard[]> {
  return (await call<MemberCard[] | null>(RPC_REQUESTS_TO_FOLLOW_ME)) ?? []
}

export async function answerFollowRequest(memberId: string, accept: boolean): Promise<void> {
  await call(RPC_ANSWER_FOLLOW_REQUEST, { p_member: memberId, p_accept: accept })
}

export async function removeFollower(memberId: string): Promise<void> {
  await call(RPC_REMOVE_FOLLOWER, { p_member: memberId })
}

/** What a page about someone says when they haven't let me see it. */
export function closedMessage(username: string): string {
  return `Only people @${username} approves can see what they watch.`
}
