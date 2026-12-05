export const DEFAULT_READING_WORDS_PER_MINUTE: number;
export interface ArticleReadingOptions {
  showWordCount?: boolean;
  showTime?: boolean;
  wordsPerMinute?: number;
  minutes?: number;
  wordCount?: number;
}
export function countArticleWords(html: string): number;
export function getArticleReadingStats(
  html: string,
  options?: ArticleReadingOptions | false,
): {
  words: number;
  minutes: number;
  wordsPerMinute: number;
  showWordCount: boolean;
  showTime: boolean;
} | null;
