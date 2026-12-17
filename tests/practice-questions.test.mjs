import test from "node:test";
import assert from "node:assert/strict";
import { extraQuestions } from "../scripts/practice-questions.mjs";

test("each series and level has fifteen well-formed additional questions", () => {
  for (const series of ["ssc", "ibps"]) {
    for (let level = 1; level <= 10; level++) {
      const questions = extraQuestions(series, level);
      assert.equal(questions.length, 15, `${series} level ${level}`);
      assert.equal(new Set(questions.map(q => q.question_text)).size, 15);
      for (const q of questions) {
        assert.equal(q.options.length, 4, q.question_text);
        assert.equal(new Set(q.options.map(option => option.id)).size, 4, q.question_text);
        assert.equal(new Set(q.options.map(option => option.text)).size, 4, q.question_text);
        assert.equal(q.options.filter(option => option.id === q.correct_option_id).length, 1, q.question_text);
        assert.ok(q.explanation && q.topic, q.question_text);
      }
    }
  }
});

test("numeric answers for all generated questions are correct", () => {
  const answerPositions = new Set();
  for (const series of ["ssc", "ibps"]) {
    for (let level = 1; level <= 10; level++) {
      const questions = extraQuestions(series, level);
      for (const q of questions.slice(0, 8)) answerPositions.add(q.correct_option_id);
      const answer = index => Number(questions[index].options.find(option => option.id === questions[index].correct_option_id).text);
      const k = level + (series === "ibps" ? 11 : 0);
      const cost = 100 * (k + 8);
      assert.equal(answer(0), level >= 7 ? cost * 2 * 0.72 : level >= 4 ? cost * 1.2 : cost * 0.1);
      assert.equal(answer(1), (k + 4) * (level >= 4 ? 4 : 3));
      assert.equal(answer(2), 10 * (k + 8) * (level >= 7 ? 0.75 : 1));
      assert.equal(answer(3), 100 * (k + 10) * (level >= 4 ? 0.21 : 0.2));
      assert.equal(answer(4), 2 * (k + 5) / (level >= 7 ? 2 : 1));
      assert.equal(answer(5), 5 * (k + 8) * (level >= 7 ? 8 : 5));
      assert.equal(answer(6), level >= 4 ? k + 26 : (k + 2) * 5);
      assert.equal(answer(7), 2 * k + 10);
    }
  }
  assert.ok(answerPositions.size > 1, "numeric answers should not always be the first option");
});

test("rejects unknown series and levels", () => {
  assert.throws(() => extraQuestions("other", 1));
  assert.throws(() => extraQuestions("ssc", 11));
});
