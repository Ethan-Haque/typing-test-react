import { SENTENCES_FETCHED } from '../lib/constants';
import type { Score, SentenceCount } from '../types';

const BASE_URL = import.meta.env.VITE_API_ENDPOINT;
const API_KEY = import.meta.env.VITE_WORD_API_KEY;

if (!BASE_URL) {
  console.error(
    'VITE_API_ENDPOINT is not set. Copy .env.example to .env — every request will fail.',
  );
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions extends RequestInit {
  /**
   * The auth endpoints answer a rejected credential with a non-2xx status and
   * a `msg` the UI is meant to show, so those calls read the body instead of
   * treating the status as a failure.
   */
  tolerateErrorStatus?: boolean;
}

/**
 * Every call carries the API key and the session cookie. The API derives the
 * signed-in user from that cookie, which is why score submission sends no
 * username.
 */
async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const { tolerateErrorStatus = false, ...init } = options;
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'x-api-key': API_KEY,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  if (!response.ok && !tolerateErrorStatus) {
    throw new ApiError(`${init.method ?? 'GET'} ${path} failed`, response.status);
  }
  return response;
}

async function getJson<T>(path: string, options?: RequestOptions): Promise<T> {
  const response = await request(path, options);
  return (await response.json()) as T;
}

async function postJson<T>(path: string, body: unknown, options?: RequestOptions): Promise<T> {
  const response = await request(path, { ...options, method: 'POST', body: JSON.stringify(body) });
  return (await response.json()) as T;
}

export interface Credentials {
  username: string;
  passcode: string;
}

export interface ScorePayload {
  accuracy: string;
  wpm: string;
  sentencecount: SentenceCount;
  timer: number;
}

/** Returns the raw sentence text; the caller slices it to the chosen length. */
export async function fetchSentences(count: number = SENTENCES_FETCHED): Promise<string> {
  const response = await request(`/sentences/${count}`);
  return response.text();
}

export function checkUserExists(username: string): Promise<{ exists: boolean }> {
  return getJson(`/user/${encodeURIComponent(username)}`, { tolerateErrorStatus: true });
}

export function login(credentials: Credentials): Promise<{ loggedIn: boolean; msg?: string }> {
  return postJson('/user/login', credentials, { tolerateErrorStatus: true });
}

export function signup(credentials: Credentials): Promise<{ success: boolean; msg?: string }> {
  return postJson('/user', credentials, { tolerateErrorStatus: true });
}

export function getSession(): Promise<{ loggedIn: boolean; username?: string }> {
  return getJson('/user/session', { tolerateErrorStatus: true });
}

export async function submitScore(payload: ScorePayload): Promise<void> {
  await request('/score', { method: 'POST', body: JSON.stringify(payload) });
}

export function getScores(sentenceCount: SentenceCount): Promise<Score[]> {
  return getJson(`/score/all?sentencecount=${sentenceCount}`);
}
