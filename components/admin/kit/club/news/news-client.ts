'use client';
/**
 * Public site › News, the browser half's shared pieces (Club Website Stage 4, Session 4B): the route's and the page's
 * addresses. Types come from the server modules as types only.
 */

export const newsApi = (orgSlug: string, params: Record<string, string> = {}): string =>
  `/api/admin/news?${new URLSearchParams({ orgSlug, ...params }).toString()}`;

/** The News page (Public site › News). */
const newsPath = (orgSlug: string): string => `/${orgSlug}/admin/public-site/news`;
/** The News page with a post's window open (the photo window's "In N News posts" doors). */
export const newsPostPath = (orgSlug: string, postId: string): string => `${newsPath(orgSlug)}?post=${encodeURIComponent(postId)}`;
/** The News page opening Write a post (or Post this win) with a photo already added (w16). */
export const newsWithPhoto = (orgSlug: string, photoId: string): string => `${newsPath(orgSlug)}?photo=${encodeURIComponent(photoId)}`;
