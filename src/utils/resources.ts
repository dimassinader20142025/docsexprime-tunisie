import { Article, QAPair } from '../types';
import { articles as staticArticles } from '../data/articles';
import { fetchJsonWithRetry } from './api';
import { createSharedResource } from './sharedResource';

const EMPTY_QUESTIONS: QAPair[] = [];
const QUESTIONS_CACHE_KEY = 'docsexprime_cache_questions';
const ARTICLES_CACHE_KEY = 'docsexprime_cache_articles';

function readCachedArticles(): Article[] {
  if (typeof window === 'undefined') return staticArticles;
  try {
    const cached = localStorage.getItem(ARTICLES_CACHE_KEY);
    if (!cached) return staticArticles;
    const parsed = JSON.parse(cached);
    return Array.isArray(parsed) && parsed.length >= staticArticles.length ? parsed : staticArticles;
  } catch {
    return staticArticles;
  }
}

if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(QUESTIONS_CACHE_KEY);
  } catch {
    // Storage can be unavailable in private or restricted browsing contexts.
  }
}

const articlesResource = createSharedResource<Article[]>('articles', readCachedArticles());
const questionsResource = createSharedResource<QAPair[]>('questions', EMPTY_QUESTIONS);

export const subscribeArticles = articlesResource.subscribe;
export const subscribeQuestions = questionsResource.subscribe;
export const getArticlesSnapshot = () => articlesResource.getSnapshot() ?? staticArticles;
export const getQuestionsSnapshot = () => questionsResource.getSnapshot() ?? EMPTY_QUESTIONS;

export function setQuestionsResource(questions: QAPair[]) {
  questionsResource.set(questions);
}

export async function refreshArticles(): Promise<Article[]> {
  const data = await articlesResource.refresh(() =>
    fetchJsonWithRetry<Article[]>('/api/articles', undefined, 3, 600)
  );
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(ARTICLES_CACHE_KEY, JSON.stringify(data));
    } catch {
      // Articles remain available from the in-memory cache when storage is full.
    }
  }
  return data;
}

export async function refreshQuestions(): Promise<QAPair[]> {
  return questionsResource.refresh(() =>
    fetchJsonWithRetry<QAPair[]>('/api/questions', undefined, 3, 600)
  );
}
