import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { extraQuestions } from "./practice-questions.mjs";

function stableId(rootId, level, position) {
  const hex = createHash("sha256").update(`examforge-practice-v1:${rootId}:${level}:${position}`).digest("hex").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
}

async function originalSets() {
  const source = await readFile(new URL("../supabase/migrations/20261029100000_exam_levels.sql", import.meta.url), "utf8");
  const sets = new Map();
  const pattern = /\('(ssc|ibps)',\s*(\d+),\s*'([\s\S]*?)'::jsonb\)/g;
  for (const match of source.matchAll(pattern)) {
    const items = JSON.parse(match[3].replace(/''/g, "'"));
    if (items.length !== 5) throw new Error(`Expected five original questions for ${match[1]} level ${match[2]}.`);
    sets.set(`${match[1]}:${match[2]}`, items.map(([text, a, b, c, d, correct, explanation, topic]) => ({
      question_text: text,
      options: [a, b, c, d].map((value, index) => ({ id: String.fromCharCode(65 + index), text: value })),
      correct_option_id: correct,
      explanation,
      topic
    })));
  }
  if (sets.size !== 18) throw new Error("The authored question sets are incomplete.");
  return sets;
}

function validateQuestion(question) {
  if (!question.question_text || !question.topic || !question.explanation || question.options.length !== 4 ||
      new Set(question.options.map(option => option.id)).size !== 4 ||
      new Set(question.options.map(option => option.text)).size !== 4 ||
      !question.options.some(option => option.id === question.correct_option_id)) {
    throw new Error(`Invalid question: ${question.question_text}`);
  }
}

async function seedSeries(connection, originals, slug, series) {
  const [roots] = await connection.execute(
    `SELECT e.* FROM exams e JOIN categories c ON c.id=e.category_id
     WHERE c.slug=? AND e.level=1 AND e.series_id=e.id FOR UPDATE`, [slug]
  );
  if (roots.length !== 1) throw new Error(`Expected exactly one level-1 ${slug} series; found ${roots.length}.`);
  const root = roots[0];
  for (let level = 1; level <= 10; level++) {
    const examId = level === 1 ? root.id : stableId(root.id, level, 0);
    const [existingExams] = await connection.execute("SELECT id FROM exams WHERE series_id=? AND level=? FOR UPDATE", [root.id, level]);
    if (existingExams.length && existingExams[0].id !== examId) {
      throw new Error(`Level ${level} in ${slug} already exists and was not created by this seed. No changes were made.`);
    }
    if (!existingExams.length) {
      await connection.execute(
        `INSERT INTO exams (id,category_id,series_id,level,title,description,duration_minutes,total_marks,negative_marking_rate,is_published,archived)
         VALUES (?,?,?,?,?,?,?,?,?,?,FALSE)`,
        [examId, root.category_id, root.id, level, root.title, `Level ${level} of 10. ${root.description}`,
          root.duration_minutes, root.total_marks, root.negative_marking_rate, root.is_published]
      );
    }
    const [existingQuestions] = await connection.execute(
      "SELECT id,position,archived FROM questions WHERE exam_id=? ORDER BY position FOR UPDATE", [examId]
    );
    const generated = [...(level === 1 ? [] : originals.get(`${series}:${level}`)), ...extraQuestions(series, level)];
    if (generated.length !== (level === 1 ? 15 : 20)) throw new Error(`Invalid set size for ${slug} level ${level}.`);
    generated.forEach(validateQuestion);

    const offset = level === 1 ? 5 : 0;
    if (existingQuestions.length > 0) {
      if (existingQuestions.length === 20 &&
          existingQuestions.every((row, index) => row.position === index + 1 && !row.archived) &&
          generated.every((_, index) =>
        existingQuestions[index + offset]?.id === stableId(root.id, level, index + offset + 1) &&
        !existingQuestions[index + offset].archived
      )) continue;
      if (level !== 1 || existingQuestions.length !== 5 ||
          existingQuestions.some((row, index) => row.position !== index + 1 || row.archived)) {
        throw new Error(`Level ${level} in ${slug} has existing or edited content; refusing to overwrite it.`);
      }
    } else if (level === 1) {
      throw new Error(`Level 1 in ${slug} is missing its original questions.`);
    }
    if (level === 1) {
      const [[{ count }]] = await connection.execute("SELECT COUNT(*) AS count FROM exam_sessions WHERE exam_id=?", [examId]);
      if (Number(count) > 0) {
        throw new Error(`Level 1 in ${slug} already has attempts; adding questions would change their results. No changes were made.`);
      }
    }
    for (const [index, item] of generated.entries()) {
      const position = index + offset + 1;
      await connection.execute(
        `INSERT INTO questions (id,exam_id,question_text,options_json,correct_option_id,explanation,topic,position,archived)
         VALUES (?,?,?,?,?,?,?,?,FALSE)`,
        [stableId(root.id, level, position), examId, item.question_text, JSON.stringify(item.options),
          item.correct_option_id, item.explanation, item.topic, position]
      );
    }
  }
}

const originals = await originalSets();
const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "examforge"
});
let locked = false;
try {
  const [[lock]] = await connection.query("SELECT GET_LOCK('examforge-practice-seed', 10) AS acquired");
  if (lock.acquired !== 1) throw new Error("Could not acquire the practice seed lock.");
  locked = true;
  await connection.beginTransaction();
  await seedSeries(connection, originals, "ssc", "ssc");
  await seedSeries(connection, originals, "banking", "ibps");
  await connection.commit();
  console.log("Practice sets ready: SSC CGL and IBPS PO, 10 levels each, 20 questions per level.");
} catch (error) {
  await connection.rollback();
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  if (locked) await connection.query("SELECT RELEASE_LOCK('examforge-practice-seed')");
  await connection.end();
}
