import { NextRequest, NextResponse } from "next/server";
import { getPool, uuid } from "@/lib/mysql";
import { currentUserId } from "@/lib/auth";
import { calculateExamScore } from "@/lib/exam-utils";

const parseJson = (value: unknown, fallback: unknown) => {
  if (typeof value === "string") { try { return JSON.parse(value); } catch { return fallback; } }
  return value ?? fallback;
};

export async function POST(request: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const body = await request.json().catch(() => ({}));
  const pool = await getPool();
  const userId = await currentUserId();

  try {
    async function getCatalog() {
      const [rows] = await pool.query<any[]>(
        `SELECT e.*, c.id category_table_id,c.name,c.slug,c.icon,
          (SELECT COUNT(*) FROM questions q WHERE q.exam_id=e.id AND q.archived=FALSE) question_count
         FROM exams e JOIN categories c ON c.id=e.category_id
         WHERE e.is_published=TRUE AND e.archived=FALSE ORDER BY e.created_at,e.title,e.level`
      );
      const result = [];
      for (const e of rows as any[]) {
        let completed=false, unlocked=e.level===1, bestScore:null|number=null, latestScore:null|number=null, latestResultId:null|string=null;
        if (userId) {
          const [[progress]] = await pool.query<any[]>(
            `SELECT 
              EXISTS(SELECT 1 FROM submissions s WHERE s.user_id=? AND s.exam_id=? AND s.submitted_at IS NOT NULL) completed,
              MAX(s.score) best_score
             FROM submissions s WHERE s.user_id=? AND s.exam_id=?`,
            [userId,e.id,userId,e.id]
          );
          completed=Number(progress?.completed||0)>0;
          bestScore=progress?.best_score===null?null:Number(progress?.best_score);
          if (e.level>1) {
            const [[earlier]] = await pool.query<any[]>(
              `SELECT COUNT(*) count FROM exams prev
               WHERE prev.series_id=? AND prev.level=? AND prev.is_published=TRUE
                 AND EXISTS(SELECT 1 FROM submissions s WHERE s.user_id=? AND s.exam_id=prev.id)`,
              [e.series_id,e.level-1,userId]
            );
            unlocked=Number(earlier?.count||0)>0;
          }
          const [[latest]]=await pool.query<any[]>("SELECT id,score FROM submissions WHERE user_id=? AND exam_id=? ORDER BY submitted_at DESC LIMIT 1",[userId,e.id]);
          latestScore=latest?Number(latest.score):null; latestResultId=latest?.id||null;
        }
        result.push({
          id:e.id,category_id:e.category_id,series_id:e.series_id,level:Number(e.level),title:e.title,description:e.description,
          duration_minutes:e.duration_minutes,total_marks:Number(e.total_marks),negative_marking_rate:Number(e.negative_marking_rate),
          question_count:Number(e.question_count),completed,unlocked,best_score:bestScore,latest_score:latestScore,latest_result_id:latestResultId,
          categories:{id:e.category_id,name:e.name,slug:e.slug,icon:e.icon}
        });
      }
      return result;
    }

    if (name === "get_catalog") {
      return NextResponse.json({ data: await getCatalog() });
    }

    if (name === "is_admin") {
      if (!userId) return NextResponse.json({ data: false });
      const [[user]]=await pool.query<any[]>("SELECT is_admin FROM users WHERE id=?",[userId]);
      return NextResponse.json({ data: Boolean(user?.is_admin) });
    }

    if (name === "get_exam_details") {
      const examId=String(body.p_exam_id||"");
      const catalog = await getCatalog();
      const exam = catalog.find(item => item.id === examId);
      if (!exam) return NextResponse.json({ error:"This mock test is not available." },{status:404});
      const levels = catalog.filter(item => item.series_id === exam.series_id);
      return NextResponse.json({data:{exam,levels}});
    }

    if (name === "start_exam") {
      if (!userId) return NextResponse.json({error:"Sign in to start a test."},{status:401});
      const examId=String(body.p_exam_id||"");
      const [[exam]]=await pool.query<any[]>("SELECT * FROM exams WHERE id=? AND is_published=TRUE AND archived=FALSE",[examId]);
      if (!exam) return NextResponse.json({error:"This mock test is not available."},{status:404});
      if (exam.level>1) {
        const [[earlier]]=await pool.query<any[]>(
          `SELECT EXISTS(SELECT 1 FROM submissions s JOIN exams e ON e.id=s.exam_id
           WHERE s.user_id=? AND e.series_id=? AND e.level=? ) complete`,
          [userId,exam.series_id,exam.level-1]);
        if (!earlier?.complete) return NextResponse.json({error:"Complete the earlier level first."},{status:403});
      }
      let [[session]]=await pool.query<any[]>("SELECT * FROM exam_sessions WHERE user_id=? AND exam_id=? AND status='active' LIMIT 1",[userId,examId]);
      if (!session) {
        const [questions]=await pool.query<any[]>("SELECT id,question_text,options_json,topic FROM questions WHERE exam_id=? AND archived=FALSE ORDER BY position",[examId]);
        if (!questions.length) return NextResponse.json({error:"This mock test does not have questions yet."},{status:400});
        const ids=(questions as any[]).map(q=>q.id);
        const id=uuid(), expires=new Date(Date.now()+exam.duration_minutes*60000);
        await pool.query("INSERT INTO exam_sessions (id,user_id,exam_id,question_ids_json,answers_json,review_ids_json,expires_at) VALUES (?,?,?,?,?,?,?)",
          [id,userId,examId,JSON.stringify(ids),JSON.stringify({}),JSON.stringify([]),expires]);
        [[session]]=await pool.query<any[]>("SELECT * FROM exam_sessions WHERE id=?",[id]);
      }
      const [questions]=await pool.query<any[]>("SELECT id,question_text,options_json,correct_option_id,explanation,topic,position FROM questions WHERE exam_id=? AND archived=FALSE ORDER BY position",[examId]);
      return NextResponse.json({data:{
        id:session.id,exam_id:examId,started_at:session.started_at,expires_at:session.expires_at,
        duration_minutes:exam.duration_minutes,total_marks:Number(exam.total_marks),negative_marking_rate:Number(exam.negative_marking_rate),
        questions:(questions as any[]).map(q=>({id:q.id,question_text:q.question_text,options:parseJson(q.options_json,[]),topic:q.topic})),
        answers_json:parseJson(session.answers_json,{}),review_ids:parseJson(session.review_ids_json,[])
      }});
    }

    if (name === "save_exam_progress") {
      if (!userId) return NextResponse.json({error:"Sign in first."},{status:401});
      await pool.query("UPDATE exam_sessions SET answers_json=?,review_ids_json=? WHERE id=? AND user_id=? AND status='active'",
        [JSON.stringify(body.p_answers||{}),JSON.stringify(body.p_review_ids||[]),String(body.p_session_id||""),userId]);
      return NextResponse.json({data:true});
    }

    if (name === "submit_exam") {
      if (!userId) return NextResponse.json({error:"Sign in first."},{status:401});
      const sessionId=String(body.p_session_id||"");
      const [[session]]=await pool.query<any[]>("SELECT * FROM exam_sessions WHERE id=? AND user_id=? AND status='active'",[sessionId,userId]);
      if (!session) return NextResponse.json({error:"The test session is no longer active."},{status:404});
      const [[exam]]=await pool.query<any[]>("SELECT * FROM exams WHERE id=?",[session.exam_id]);
      const [questions]=await pool.query<any[]>("SELECT id,correct_option_id FROM questions WHERE exam_id=? AND archived=FALSE ORDER BY position",[session.exam_id]);
      const answers=body.p_answers&&typeof body.p_answers==="object"?body.p_answers:parseJson(session.answers_json,{});
      let correct=0,incorrect=0,attempted=0;
      for (const q of questions as any[]) { const answer=answers[q.id]; if(answer){attempted++;if(answer===q.correct_option_id)correct++;else incorrect++;} }
      const score=calculateExamScore(correct, incorrect);
      const accuracy=attempted?correct/attempted*100:0;
      const timeTaken=Math.max(0,Math.floor((Date.now()-new Date(session.started_at).getTime())/1000));
      const id=uuid();
      await pool.query("INSERT INTO submissions (id,session_id,user_id,exam_id,score,total_marks,accuracy_percentage,time_taken_seconds,attempted_count,correct_count,incorrect_count,answers_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        [id,sessionId,userId,session.exam_id,score.toFixed(2),exam.total_marks,accuracy.toFixed(2),timeTaken,attempted,correct,incorrect,JSON.stringify(answers)]);
      await pool.query("UPDATE exam_sessions SET status='completed',submitted_at=CURRENT_TIMESTAMP,answers_json=? WHERE id=?", [JSON.stringify(answers),sessionId]);
      return NextResponse.json({data:id});
    }

    if (name === "get_result") {
      if (!userId) return NextResponse.json({error:"Sign in to view results."},{status:401});
      const id=String(body.p_submission_id||"");
      const [[s]]=await pool.query<any[]>("SELECT s.*,e.title exam_title,e.series_id,e.level FROM submissions s JOIN exams e ON e.id=s.exam_id WHERE s.id=? AND s.user_id=?",[id,userId]);
      if (!s) return NextResponse.json({error:"Result not found."},{status:404});
      const [questions]=await pool.query<any[]>("SELECT id,question_text,options_json,correct_option_id,explanation,topic FROM questions WHERE exam_id=? AND archived=FALSE ORDER BY position",[s.exam_id]);
      const answers=parseJson(s.answers_json,{});
      const [[rankRow]]=await pool.query<any[]>(
        `SELECT 1+(SELECT COUNT(*) FROM (
          SELECT u.user_id,MAX(u.score) best FROM submissions u WHERE u.exam_id=? GROUP BY u.user_id
        ) b WHERE b.best>?) rank_value`,
        [s.exam_id,Number(s.score)]);
      const [[{participants}]]=await pool.query<any[]>("SELECT COUNT(DISTINCT user_id) participants FROM submissions WHERE exam_id=?",[s.exam_id]);
      const percentile=participants?((Number(participants)-Number(rankRow?.rank_value||1))/Number(participants)*100):0;
      return NextResponse.json({data:{
        id:s.id,exam_id:s.exam_id,exam_title:s.exam_title,score:Number(s.score),total_marks:Number(s.total_marks),series_id:s.series_id,level:Number(s.level),
        accuracy_percentage:Number(s.accuracy_percentage),time_taken_seconds:s.time_taken_seconds,attempted_count:s.attempted_count,correct_count:s.correct_count,
        incorrect_count:s.incorrect_count,answers_json:answers,submitted_at:s.submitted_at,rank:Number(rankRow?.rank_value||1),total_participants:Number(participants),percentile,
        questions:(questions as any[]).map(q=>({...q,options:parseJson(q.options_json,[])}))
      }});
    }

    if (name === "get_dashboard") {
      if (!userId) return NextResponse.json({error:"Sign in to view your dashboard."},{status:401});
      const [[stats]]=await pool.query<any[]>(
        `SELECT COUNT(*) total_tests,COALESCE(AVG(score/total_marks*100),0) average_score,
          COALESCE(AVG(accuracy_percentage),0) average_accuracy FROM submissions WHERE user_id=?`,
        [userId]);
      const [history]=await pool.query<any[]>(
        `SELECT s.id,s.exam_id,e.title exam_title,s.score,s.total_marks,s.accuracy_percentage,s.submitted_at
         FROM submissions s JOIN exams e ON e.id=s.exam_id WHERE s.user_id=? ORDER BY s.submitted_at DESC LIMIT 100`,
        [userId]);
      return NextResponse.json({data:{stats:{total_tests:Number(stats?.total_tests||0),average_score:Number(stats?.average_score||0),average_accuracy:Number(stats?.average_accuracy||0),overall_rank:null},history}});
    }

    if (name === "get_leaderboard") {
      const examId=String(body.p_exam_id||"");
      const [rows]=await pool.query<any[]>(
        `SELECT u.id user_id,u.full_name,
          b.score,b.time_taken_seconds,b.submitted_at
         FROM users u JOIN (
          SELECT s.user_id,MAX(s.score) score FROM submissions s WHERE s.exam_id=? GROUP BY s.user_id
         ) x ON x.user_id=u.id
         JOIN submissions b ON b.user_id=u.id AND b.exam_id=? AND b.score=x.score
         GROUP BY u.id,u.full_name,b.score,b.time_taken_seconds,b.submitted_at
         ORDER BY b.score DESC,b.time_taken_seconds ASC,b.submitted_at ASC`,
        [examId,examId]);
      const entries=(rows as any[]).map((r,i)=>({user_id:r.user_id,full_name:r.full_name||"Aspirant",score:Number(r.score),time_taken_seconds:r.time_taken_seconds,submitted_at:r.submitted_at,rank:i+1}));
      return NextResponse.json({data:{entries,current_user:entries.find(e=>e.user_id===userId)||null,total_participants:entries.length}});
    }

    if (name === "record_guest_visit") {
      const visitor=String(body.p_visitor_id||"");
      if (!visitor) return NextResponse.json({data:true});
      const day=new Date().toISOString().slice(0,10);
      await pool.query(
        `INSERT INTO guest_visits(id,visitor_id,day,page_views) VALUES(?,?,?,1)
         ON DUPLICATE KEY UPDATE page_views=page_views+1`,
        [uuid(),visitor,day]);
      return NextResponse.json({data:true});
    }

    if (name === "admin_overview") {
      const [[totals]]=await pool.query<any[]>("SELECT (SELECT COUNT(*) FROM users) registered_users,(SELECT COUNT(*) FROM submissions) total_attempts,(SELECT COUNT(*) FROM exams WHERE is_published=TRUE) exam_series");
      const [guestDays]=await pool.query<any[]>("SELECT day,COUNT(*) browsers,SUM(page_views) page_views FROM guest_visits GROUP BY day ORDER BY day DESC LIMIT 30");
      return NextResponse.json({data:{registered_users:Number(totals.registered_users),total_attempts:Number(totals.total_attempts),exam_series:Number(totals.exam_series),guest_days:(guestDays as any[]).map(d=>({day:d.day,browsers:Number(d.browsers),page_views:Number(d.page_views)}))}});
    }

    if (name === "admin_users_list") {
      const search=String(body.p_search||"").toLowerCase();
      const page=Math.max(0,Number(body.p_page||0));
      const [rows]=await pool.query<any[]>(
        `SELECT u.*, (SELECT COUNT(*) FROM submissions s WHERE s.user_id=u.id) tests_completed,
          (SELECT AVG(s.score/s.total_marks*100) FROM submissions s WHERE s.user_id=u.id) average_score
         FROM users u WHERE (?='' OR LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ?) LIMIT 25 OFFSET ?`,
        [search,`%${search}%`,`%${search}%`,page*25]);
      const [[{total}]]=await pool.query<any[]>(
        `SELECT COUNT(*) total FROM users u WHERE (?='' OR LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ?)`,
        [search,`%${search}%`,`%${search}%`]);
      return NextResponse.json({data:{total:Number(total),users:(rows as any[]).map(u=>({id:u.id,full_name:u.full_name,email:u.email,registered_at:u.created_at,last_sign_in_at:u.last_sign_in_at,tests_completed:Number(u.tests_completed),average_score:u.average_score===null?0:Number(u.average_score)}))}});
    }

    if (name === "admin_attempts") {
      const userIdParam=String(body.p_user_id||"");
      const page=Math.max(0,Number(body.p_page||0));
      const [attempts]=await pool.query<any[]>(
        `SELECT s.*,e.title exam_title,e.level FROM submissions s JOIN exams e ON e.id=s.exam_id WHERE s.user_id=? ORDER BY s.submitted_at DESC LIMIT 25 OFFSET ?`,
        [userIdParam,page*25]);
      const [[{total}]]=await pool.query<any[]>("SELECT COUNT(*) total FROM submissions WHERE user_id=?",[userIdParam]);
      const [activeSessions]=await pool.query<any[]>(
        `SELECT x.*,e.title exam_title,e.level FROM exam_sessions x JOIN exams e ON e.id=x.exam_id WHERE x.user_id=? AND x.status='active' ORDER BY x.started_at DESC`,
        [userIdParam]);
      return NextResponse.json({data:{total:Number(total),attempts:(attempts as any[]).map(a=>({...a,score:Number(a.score),total_marks:Number(a.total_marks),accuracy_percentage:Number(a.accuracy_percentage)})),active_sessions:activeSessions}});
    }

    if (name === "admin_result") {
      const id=String(body.p_submission_id||"");
      const [[r]]=await pool.query<any[]>("SELECT s.*,e.title exam_title,e.level FROM submissions s JOIN exams e ON e.id=s.exam_id WHERE s.id=?",[id]);
      if (!r) return NextResponse.json({error:"Submission not found."},{status:404});
      const [questions]=await pool.query<any[]>("SELECT id,question_text,options_json,correct_option_id,explanation,topic FROM questions WHERE exam_id=? ORDER BY position",[r.exam_id]);
      return NextResponse.json({data:{exam_title:r.exam_title,level:r.level,score:Number(r.score),total_marks:Number(r.total_marks),answers_json:parseJson(r.answers_json,{}),questions:(questions as any[]).map(q=>({...q,options:parseJson(q.options_json,[])}))}});
    }

    if (name === "admin_content") {
      const [categories]=await pool.query<any[]>("SELECT * FROM categories ORDER BY name");
      const [exams]=await pool.query<any[]>("SELECT e.*,(SELECT COUNT(*)>0 FROM exam_sessions s WHERE s.exam_id=e.id) has_sessions,(SELECT COUNT(*) FROM questions q WHERE q.exam_id=e.id) question_count FROM exams e ORDER BY e.created_at,e.level");
      const examId=body.p_exam_id?String(body.p_exam_id):null;
      let questions:any[]=[];
      if (examId) {
        const [qRows]=await pool.query<any[]>("SELECT * FROM questions WHERE exam_id=? ORDER BY position",[examId]);
        questions=(qRows as any[]).map(q=>({...q,options:parseJson(q.options_json,[]),options_json:undefined}));
      }
      return NextResponse.json({data:{categories,exams:(exams as any[]).map(e=>({...e,total_marks:Number(e.total_marks),negative_marking_rate:Number(e.negative_marking_rate),has_sessions:Boolean(e.has_sessions)})),questions}});
    }

    if (name === "admin_save_category") {
      const id=body.p_id?String(body.p_id):uuid();
      await pool.query(`INSERT INTO categories(id,name,slug,icon) VALUES(?,?,?,?)
        ON DUPLICATE KEY UPDATE name=VALUES(name),slug=VALUES(slug),icon=VALUES(icon)`,
        [id,String(body.p_name||"").trim(),String(body.p_slug||"").trim(),String(body.p_icon||"landmark")]);
      return NextResponse.json({data:id});
    }

    if (name === "admin_save_exam") {
      const data=body.p_data||{};
      const id=body.p_id?String(body.p_id):uuid();
      if (!body.p_id) {
        await pool.query("INSERT INTO exams(id,category_id,series_id,level,title,description,duration_minutes,total_marks,negative_marking_rate,is_published) VALUES(?,?,?,?,?,?,?,?,?,?)",
          [id,String(data.category_id),null,1,String(data.title).trim(),String(data.description||""),Number(data.duration_minutes),Number(data.total_marks),Number(data.negative_marking_rate),false]);
        await pool.query("UPDATE exams SET series_id=id WHERE id=?",[id]);
      } else {
        await pool.query("UPDATE exams SET category_id=?,level=?,title=?,description=?,duration_minutes=?,total_marks=?,negative_marking_rate=?,is_published=? WHERE id=?",
          [String(data.category_id),Number(data.level),String(data.title).trim(),String(data.description||""),Number(data.duration_minutes),Number(data.total_marks),Number(data.negative_marking_rate),Boolean(data.is_published),id]);
      }
      return NextResponse.json({data:id});
    }

    if (name === "admin_save_question") {
      const id=body.p_id?String(body.p_id):uuid();
      const data=body.p_data||{};
      await pool.query(`INSERT INTO questions(id,exam_id,question_text,options_json,correct_option_id,explanation,topic,position)
        VALUES(?,?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE question_text=VALUES(question_text),options_json=VALUES(options_json),correct_option_id=VALUES(correct_option_id),explanation=VALUES(explanation),topic=VALUES(topic),position=VALUES(position)`,
        [id,String(body.p_exam_id),String(data.question_text||""),JSON.stringify(data.options||[]),String(data.correct_option_id||"A"),String(data.explanation||""),String(data.topic||"General"),Number(data.position||1)]);
      return NextResponse.json({data:id});
    }

    if (name === "admin_archive") {
      const kind=String(body.p_kind||""),id=String(body.p_id||"");
      if (kind==="series") await pool.query("UPDATE exams SET archived=TRUE WHERE series_id=?",[id]);
      if (kind==="level") await pool.query("UPDATE exams SET archived=TRUE WHERE id=?",[id]);
      if (kind==="question") await pool.query("UPDATE questions SET archived=TRUE WHERE id=?",[id]);
      return NextResponse.json({data:true});
    }

    return NextResponse.json({error:`Unknown RPC: ${name}`},{status:404});
  } catch (error) {
    console.error(error);
    return NextResponse.json({error:error instanceof Error?error.message:"Database operation failed."},{status:500});
  }
}
