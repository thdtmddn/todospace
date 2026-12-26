-- "날짜 없음" 작업을 저장할 수 있게 한다.
ALTER TABLE public.tasks ALTER COLUMN scheduled_date DROP NOT NULL;
