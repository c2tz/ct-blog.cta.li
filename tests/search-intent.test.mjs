import assert from "node:assert/strict";
import test from "node:test";
import { isArticleQuestion } from "../src/assets/js/app/site-search-intent.js";

test("keeps article names, keywords and requests to find articles in ordinary search", () => {
  for (const query of [
    "",
    "?",
    "test",
    "Bienvenue sur ct-blog",
    "Astro Material Web",
    "cherche un article sur Astro",
    "Je recherche un article sur les outils",
    "Quels articles parlent du blog ?",
    "Où trouver un article sur Astro ?",
    "Peux-tu me trouver un article sur Astro ?",
    "un article sur les outils ?",
    "Comment",
    "Pourquoi ?",
    "À quoi",
    "Est-ce que",
    "Qu’est-ce que",
    "C’est quoi",
    "Gaia pourquoi",
    "Le pourquoi de Gaia",
    "Commentaires sur Gaia",
    "Quelques étoiles",
    "Quel article explique Gaia",
    "Dans quel article trouver Gaia",
    "Où puis-je trouver les articles sur Gaia",
  ]) {
    assert.equal(isArticleQuestion(query), false, query);
  }
});

test("recognizes short French interrogative openings without final punctuation", () => {
  for (const query of [
    "Pourquoi Gaia",
    "Comment Gaia",
    "Quand Gaia",
    "Combien d’étoiles",
    "Qui observe",
    "Que mesure Gaia",
    "Quoi mesurer avec Gaia",
    "Où est Gaia",
    "ou est Gaia",
    "QUELLE EST LA MISSION",
    "Quels sont les résultats",
    "Lequel est le plus précis",
    "Laquelle mesure les distances",
    "À quoi sert Gaia",
    "De qui dépend Gaia",
    "Avec quelle précision Gaia mesure les distances",
    "Depuis quand Gaia observe les étoiles",
    "D’où viennent les erreurs",
    "Est-ce que Gaia observe encore",
    "Est-ce qu’une parallaxe peut être négative",
    "Qu’est-ce qui explique cette erreur",
    "Qu'est-ce qu'une parallaxe",
    "Qu’observe Gaia",
    "C’est quoi Gaia",
    "cest quoi Gaia",
    "Ça veut dire quoi parallaxe",
    "Quelle valeur mesure cet article",
    "Pourquoi Gaia !",
  ]) {
    assert.equal(isArticleQuestion(query), true, query);
  }
});

test("recognizes questions, a question mark and explanation requests", () => {
  for (const query of [
    "De quoi parle le blog ?",
    "Pourquoi ce blog existe",
    "Comment fonctionne ce blog",
    "Le blog ?",
    "Qui écrit ?",
    "Est-ce que ce blog a un calendrier ?",
    "Qu’est-ce que ce blog propose",
    "Explique le but du blog",
    "Peux-tu m’expliquer le blog",
    "Résume les articles du blog",
    "Les publications sont régulières ?",
  ]) {
    assert.equal(isArticleQuestion(query), true, query);
  }
});

test("gives an exact article title priority over question-like wording", () => {
  assert.equal(
    isArticleQuestion("Comment fonctionne Astro ?", ["Comment fonctionne Astro ?"]),
    false,
  );
  assert.equal(isArticleQuestion("RESUME DU BLOG", ["Résumé du blog"]), false);
  assert.equal(isArticleQuestion("Pourquoi Gaia", ["Pourquoi Gaia"]), false);
  assert.equal(isArticleQuestion("A quoi sert Gaia", ["À quoi sert Gaia"]), false);
  assert.equal(
    isArticleQuestion("Pourquoi utiliser Astro ?", ["Comment fonctionne Astro ?"]),
    true,
  );
  assert.equal(isArticleQuestion(`Pourquoi ${"a".repeat(1200)} ?`), false);
});
