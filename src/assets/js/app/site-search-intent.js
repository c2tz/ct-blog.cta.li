// Conservative local detection: browsing for an article stays in Pagefind.
// Ambiguous input stays local; classification never calls the provider.
export function isArticleQuestion(value, articleTitles = []) {
  const normalize = (text) =>
    text
      .trim()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[’'–—-]/g, " ")
      .replace(/\s+/g, " ");
  const text = normalize(value);
  if (articleTitles.some((title) => normalize(title) === text)) return false;
  const explicitQuestion = /\?$/.test(text);
  if (text.length > 1200 || text.length < 8 || (text.match(/\p{L}+/gu)?.length ?? 0) < 2) {
    return false;
  }
  if (
    /^(?:(?:peux tu|pouvez vous|pourrais tu|pourriez vous)\s+)?(?:me\s+)?(?:trouv(?:e|er)|cherch(?:e|er)|recherch(?:e|er)|affich(?:e|er)|montr(?:e|er)|list(?:e|er))\b/.test(
      text,
    ) ||
    /^(?:(?:je\s+)?(?:cherche|recherche|trouve|affiche|montre|liste)(?:z)?\b|(?:un|des|les)?\s*(?:articles?|billets?|posts?)\b)/.test(
      text,
    ) ||
    /^(?:(?:dans|sur)\s+)?(?:quels?|quelles?)\s+(?:articles?|billets?|posts?|publications?)\b/.test(
      text,
    ) ||
    /^ou\s+(?:(?:puis|peux|pourrais) je\s+)?(?:trouver|chercher|lire|consulter|est|sont)\b.*\b(?:articles?|billets?|posts?|publications?)\b/.test(
      text,
    ) ||
    /^(?:y a t il|as tu|avez vous|donne|je (?:veux|voudrais|souhaite))\b.*\b(?:articles?|billets?|posts?|publications?)\b/.test(
      text,
    )
  ) {
    return false;
  }
  // French interrogative words/phrases (Alloprof and OQLF; references in guide/mode-ia.md).
  // Match whole words at the start, then require a subject beyond the opener.
  // Accents, apostrophes and hyphens are normalized above; punctuation is optional.
  const questionStart = text.match(
    /^(?:(?:qu|qui) est ce qu(?:e|i)?|est ce qu(?:e|i)?|c ?est (?:quoi|qui)|ca veut dire quoi|(?:(?:a|avec|de|d|depuis|dans|en|jusqu a|par|pour|sans|selon|sur)\s+)?(?:combien|comment|ou|pourquoi|quand|qui|que|quoi|quels?|quelles?|lequel|laquelle|lesquels|lesquelles|auquel|auxquels|auxquelles|duquel|desquels|desquelles|qu))\b/,
  );
  if (questionStart) {
    return /\p{L}/u.test(text.slice(questionStart[0].length));
  }
  return (
    /^(?:(?:peux tu|pouvez vous|pourrais tu|pourriez vous)\s+)?(?:m\s+)?(?:expliqu\w*|resum\w*|compar\w*|synthetis\w*)\b/.test(
      text,
    ) || explicitQuestion
  );
}
