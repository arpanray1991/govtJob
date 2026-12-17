update public.exams e
set
  total_marks = (select count(*) from public.questions q where q.exam_id = e.id and q.archived = false),
  negative_marking_rate = 1
where exists (
  select 1
  from public.questions q
  where q.exam_id = e.id
    and q.archived = false
);
