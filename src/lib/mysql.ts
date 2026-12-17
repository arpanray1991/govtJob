import mysql from "mysql2/promise";
import crypto from "node:crypto";

const database = process.env.MYSQL_DATABASE || "examforge";

export async function getPool() {
  const server = await mysql.createConnection({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || ""
  });
  await server.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await server.end();

  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true
  });
  await ensureSchema(pool);
  return pool;
}

export function uuid() {
  return crypto.randomUUID();
}

let schemaReady = false;
async function ensureSchema(pool: mysql.Pool) {
  if (schemaReady) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(80) NOT NULL DEFAULT '',
    avatar_url VARCHAR(2048) NULL,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    last_sign_in_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS categories (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    slug VARCHAR(80) NOT NULL UNIQUE,
    icon VARCHAR(40) NOT NULL DEFAULT 'landmark'
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS exams (
    id CHAR(36) PRIMARY KEY,
    category_id CHAR(36) NOT NULL,
    series_id CHAR(36) NULL,
    level TINYINT NOT NULL DEFAULT 1,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    duration_minutes INT NOT NULL,
    total_marks DECIMAL(8,2) NOT NULL,
    negative_marking_rate DECIMAL(5,4) NOT NULL DEFAULT 0,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY series_level (series_id, level)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS questions (
    id CHAR(36) PRIMARY KEY,
    exam_id CHAR(36) NOT NULL,
    question_text TEXT NOT NULL,
    options_json JSON NOT NULL,
    correct_option_id CHAR(1) NOT NULL,
    explanation TEXT NOT NULL,
    topic VARCHAR(120) NOT NULL,
    position INT NOT NULL,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE KEY exam_position (exam_id, position)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS exam_sessions (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    exam_id CHAR(36) NOT NULL,
    question_ids_json JSON NOT NULL,
    answers_json JSON NOT NULL,
    review_ids_json JSON NOT NULL,
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    submitted_at DATETIME NULL,
    UNIQUE KEY one_active_session (user_id, exam_id, status)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS submissions (
    id CHAR(36) PRIMARY KEY,
    session_id CHAR(36) NOT NULL UNIQUE,
    user_id CHAR(36) NOT NULL,
    exam_id CHAR(36) NOT NULL,
    score DECIMAL(8,2) NOT NULL,
    total_marks DECIMAL(8,2) NOT NULL,
    accuracy_percentage DECIMAL(6,2) NOT NULL,
    time_taken_seconds INT NOT NULL,
    attempted_count INT NOT NULL,
    correct_count INT NOT NULL,
    incorrect_count INT NOT NULL,
    answers_json JSON NOT NULL,
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS guest_visits (
    id CHAR(36) PRIMARY KEY,
    visitor_id VARCHAR(80) NOT NULL,
    day CHAR(10) NOT NULL,
    page_views INT NOT NULL DEFAULT 1,
    UNIQUE KEY visitor_day (visitor_id, day)
  )`);

  const [[{ count }]] = await pool.query<any[]>("SELECT COUNT(*) AS count FROM categories");
  if (Number(count) === 0) await seed(pool);
  await pool.query(
    `UPDATE exams e
     JOIN (SELECT exam_id, COUNT(*) question_count FROM questions WHERE archived=FALSE GROUP BY exam_id) q
       ON q.exam_id=e.id
     SET e.total_marks=q.question_count,e.negative_marking_rate=1`
  );
  schemaReady = true;
}

async function seed(pool: mysql.Pool) {
  const ssc = uuid(), banking = uuid(), sscExam = uuid(), bankExam = uuid();
  await pool.query("INSERT INTO categories (id,name,slug,icon) VALUES (?,?,?,?), (?,?,?,?)",
    [ssc, "SSC", "ssc", "landmark", banking, "Banking", "banking", "building"]);
  await pool.query("INSERT INTO exams (id,category_id,series_id,level,title,description,duration_minutes,total_marks,negative_marking_rate,is_published) VALUES (?,?,?,?,?,?,?,?,?,TRUE)",
    [sscExam, ssc, sscExam, 1, "SSC CGL · Foundation Mock", "A focused mix of quantitative aptitude, reasoning, English and general awareness.", 10, 5, 1]);
  await pool.query("INSERT INTO exams (id,category_id,series_id,level,title,description,duration_minutes,total_marks,negative_marking_rate,is_published) VALUES (?,?,?,?,?,?,?,?,?,TRUE)",
    [bankExam, banking, bankExam, 1, "IBPS PO · Prelims Practice", "Numerical ability, logical reasoning and English exam-style practice.", 10, 5, 1]);
  const sscQuestions = [
    ["15", "What is 25% of 80?", ["A", "B", "C", "D"], ["15","20","25","30"], "B", "25% means divide by 4: 80 / 4 = 20.", "Quantitative Aptitude"],
    ["B", "Which number comes next: 2, 6, 12, 20, ?", ["A","B","C","D"], ["28","30","32","36"], "B", "Differences are 4, 6, 8, so the next difference is 10: 30.", "Reasoning"],
    ["venerable", "Choose the synonym of venerable.", ["A","B","C","D"], ["common","respected","hostile","fragile"], "B", "Venerable means respected because of age or character.", "English"],
    ["Indira Gandhi", "Who was the first woman Prime Minister of India?", ["A","B","C","D"], ["Sarojini Naidu","Indira Gandhi","Pratibha Patil","Mother Teresa"], "B", "Indira Gandhi served as Prime Minister of India.", "General Awareness"],
    ["12", "Solve: 3x = 36.", ["A","B","C","D"], ["10","11","12","14"], "C", "Divide both sides by 3: x = 12.", "Quantitative Aptitude"]
  ];
  for (let i = 0; i < sscQuestions.length; i++) {
    const q = sscQuestions[i] as unknown as [string,string,string[],string[],string,string,string];
    await pool.query("INSERT INTO questions (id,exam_id,question_text,options_json,correct_option_id,explanation,topic,position) VALUES (?,?,?,?,?,?,?,?)",
      [uuid(),sscExam,q[1],JSON.stringify(q[3].map((text,j)=>({id:q[2][j],text}))),q[4],q[5],q[6],i+1]);
  }
  const bankQuestions = [
    ["36","If a train travels 72 km in 2 hours, what is its speed?",["A","B","C","D"],["34 km/h","36 km/h","38 km/h","40 km/h"],"B","72 / 2 = 36 km/h.","Numerical Ability"],
    ["north","A person walks north and then turns right. The direction is?",["A","B","C","D"],["east","west","north","south"],"A","Turning right from north faces east.","Reasoning"],
    ["brief","Choose the synonym of concise.",["A","B","C","D"],["lengthy","brief","uncertain","complex"],"B","Concise and brief both mean short and clear.","English"],
    ["RBI","Which institution regulates Indian banks?",["A","B","C","D"],["RBI","SEBI","IRDAI","NITI Aayog"],"A","The Reserve Bank of India regulates banks.","General Awareness"],
    ["20","What is 4 × 5?",["A","B","C","D"],["15","18","20","25"],"C","4 multiplied by 5 equals 20.","Numerical Ability"]
  ];
  for (let i=0;i<bankQuestions.length;i++) {
    const q=bankQuestions[i] as unknown as [string,string,string[],string[],string,string,string];
    await pool.query("INSERT INTO questions (id,exam_id,question_text,options_json,correct_option_id,explanation,topic,position) VALUES (?,?,?,?,?,?,?,?)",
      [uuid(),bankExam,q[1],JSON.stringify(q[3].map((text,j)=>({id:q[2][j],text}))),q[4],q[5],q[6],i+1]);
  }
}
