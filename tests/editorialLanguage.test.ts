import { test } from "node:test";
import assert from "node:assert/strict";
import { exactMediaTerm, familiarMediaTerms } from "../src/utils/editorialLanguage";
import { articleCategoryLabel } from "../src/utils/articleTopics";
test("familiar media terms use readable loanwords in both local languages", () => {
  assert.equal(exactMediaTerm("Breaking News", "ml"), "ബ്രേക്കിംഗ് ന്യൂസ്");
  assert.equal(exactMediaTerm("Breaking News", "ta"), "பிரேக்கிங் நியூஸ்");
  assert.equal(exactMediaTerm("Share", "ml"), "ഷെയർ");
  assert.equal(exactMediaTerm("Share", "ta"), "ஷேர்");
  assert.equal(articleCategoryLabel({ id: "new", category: "breaking" }, "ml"), familiarMediaTerms["breaking news"].ml);
});
test("exact UI glossary does not rewrite reporting or other meanings", () => {
  assert.equal(exactMediaTerm("The company issued new shares.", "ml"), undefined);
  assert.equal(exactMediaTerm("Emergency alert", "ta"), undefined);
  assert.equal(exactMediaTerm("Share the cost", "ml"), undefined);
});
