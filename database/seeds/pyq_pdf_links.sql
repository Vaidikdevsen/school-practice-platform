INSERT INTO public.papers (title, class_level, subject_id, year, storage_path)
VALUES
  -- Hindi
  ('CBSE Class 10 Hindi Course A (Set 3 - Code 3/4/3)', 10, 'hindi', 2023, '10/Hindi/3-4-3_Hindi (A).pdf'),
  ('CBSE Class 10 Hindi Course A (Set 1 - Code 3/5/1)', 10, 'hindi', 2023, '10/Hindi/3-5-1_Hindi (A).pdf'),
  ('CBSE Class 10 Hindi Course A (Set 2 - Code 3/5/2)', 10, 'hindi', 2023, '10/Hindi/3-5-2_Hindi (A).pdf'),

  -- Mathematics Standard
  ('CBSE Class 10 Mathematics Standard (Series 2, Set 1 - Code 30/2/1)', 10, 'maths', 2023, '10/Maths/30_2_1_Mathematics Std._cl.10.pdf'),
  ('CBSE Class 10 Mathematics Standard (Series 2, Set 2 - Code 30/2/2)', 10, 'maths', 2023, '10/Maths/30_2_2_Mathematics Std._cl.10.pdf'),
  ('CBSE Class 10 Mathematics Standard (Series 2, Set 3 - Code 30/2/3)', 10, 'maths', 2023, '10/Maths/30_2_3_Mathematics Std._cl.10.pdf'),
  ('CBSE Class 10 Mathematics Standard (Series 3, Set 1 - Code 30/3/1)', 10, 'maths', 2023, '10/Maths/30_3_1_Mathematics Std._cl.10.pdf'),

  -- Science
  ('CBSE Class 10 Science (Series 2, Set 1 - Code 31/2/1)', 10, 'science', 2023, '10/Science/31-2-1.pdf'),
  ('CBSE Class 10 Science (Series 1, Set 1 - Code 31/1/1)', 10, 'science', 2023, '10/Science/31_1_1_Science.pdf'),
  ('CBSE Class 10 Science (Series 1, Set 2 - Code 31/1/2)', 10, 'science', 2023, '10/Science/31_1_2_Science.pdf'),
  ('CBSE Class 10 Science (Series 1, Set 3 - Code 31/1/3)', 10, 'science', 2023, '10/Science/31_1_3_Science.pdf'),

  -- Social Science
  ('CBSE Class 10 Social Science (Series 1, Set 1 - Code 32/1/1)', 10, 'social-science', 2023, '10/Social Science/32_1_1_Social Science.pdf'),
  ('CBSE Class 10 Social Science (Series 1, Set 2 - Code 32/1/2)', 10, 'social-science', 2023, '10/Social Science/32_1_2_Social Science.pdf'),
  ('CBSE Class 10 Social Science (Series 1, Set 3 - Code 32/1/3)', 10, 'social-science', 2023, '10/Social Science/32_1_3_Social Science.pdf'),
  ('CBSE Class 10 Social Science (Series 2, Set 1 - Code 32/2/1)', 10, 'social-science', 2023, '10/Social Science/32_2_1_Social Science.pdf'),

  -- Artificial Intelligence
  ('CBSE Class 10 Artificial Intelligence', 10, 'ai', 2023, '10/AI/Artificial_Intelleigence.pdf')
ON CONFLICT (storage_path) DO NOTHING;