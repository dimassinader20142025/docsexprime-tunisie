import { DirectoryStructureType } from '../types';

export type AppTab = 'home' | 'articles' | 'decisions' | 'chat' | 'qa' | 'quizzes' | 'map';

export interface AppLocation {
  tab: AppTab;
  articleId: string | null;
  questionId: string | null;
  quizId: string | null;
  directoryFilter: DirectoryStructureType | 'all';
}

const TAB_PATHS: Record<AppTab, string> = {
  home: '/',
  articles: '/articles',
  decisions: '/guidance',
  chat: '/amel',
  qa: '/questions',
  quizzes: '/quizzes',
  map: '/centres',
};

const DIRECTORY_TYPES: DirectoryStructureType[] = [
  'clinic',
  'screening',
  'youth_support',
  'crisis_shelter',
  'mental_health',
];

function decodeSegment(segment: string | undefined): string | null {
  if (!segment) return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

export function parseAppLocation(input: string): AppLocation {
  const url = new URL(input, 'https://docsexprime.local');
  const segments = url.pathname.split('/').filter(Boolean);
  const directoryType = url.searchParams.get('type');

  return {
    tab: segments.length === 0 ? 'home' : (Object.keys(TAB_PATHS) as AppTab[]).find((tab) => TAB_PATHS[tab] === `/${segments[0]}`) ?? 'home',
    articleId: segments[0] === 'articles' ? decodeSegment(segments[1]) : null,
    questionId: segments[0] === 'questions' ? decodeSegment(segments[1]) : null,
    quizId: segments[0] === 'quizzes' ? decodeSegment(segments[1]) : null,
    directoryFilter: DIRECTORY_TYPES.includes(directoryType as DirectoryStructureType)
      ? directoryType as DirectoryStructureType
      : 'all',
  };
}

export function buildAppPath(
  tab: AppTab,
  resourceId?: string | null,
  directoryFilter?: DirectoryStructureType | 'all'
): string {
  const basePath = TAB_PATHS[tab];
  if (resourceId && (tab === 'articles' || tab === 'qa' || tab === 'quizzes')) {
    return `${basePath}/${encodeURIComponent(resourceId)}`;
  }
  if (tab === 'map' && directoryFilter && directoryFilter !== 'all') {
    return `${basePath}?type=${encodeURIComponent(directoryFilter)}`;
  }
  return basePath;
}
