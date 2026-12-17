-- Seed all 27 chapter-wise revision sheet PDFs pointing to the REVISION_SHEETS Supabase Storage bucket
INSERT INTO public.revision_sheets (title, class_level, subject_id, chapter_id, storage_path)
VALUES
  -- Class 10 Maths (6 chapters)
  ('Class 10 Maths: Linear Equations — Formulas & Important Questions', 10, 'maths-10', 'linear-equations', '10/maths/linear-equations.pdf'),
  ('Class 10 Maths: Arithmetic Progressions — Formulas & Important Questions', 10, 'maths-10', 'arithmetic-progressions', '10/maths/arithmetic-progressions.pdf'),
  ('Class 10 Maths: Quadratic Equations — Formulas & Important Questions', 10, 'maths-10', 'quadratic-equations', '10/maths/quadratic-equations.pdf'),
  ('Class 10 Maths: Triangles — Formulas & Important Questions', 10, 'maths-10', 'triangles', '10/maths/triangles.pdf'),
  ('Class 10 Maths: Introduction to Trigonometry — Formulas & Important Questions', 10, 'maths-10', 'trigonometry', '10/maths/trigonometry.pdf'),
  ('Class 10 Maths: Statistics and Probability — Formulas & Important Questions', 10, 'maths-10', 'statistics-10', '10/maths/statistics-10.pdf'),

  -- Class 10 Science (5 chapters)
  ('Class 10 Science: Chemical Reactions and Equations — Formulas & Important Questions', 10, 'science-10', 'chemical-reactions', '10/science/chemical-reactions.pdf'),
  ('Class 10 Science: Acids, Bases and Salts — Formulas & Important Questions', 10, 'science-10', 'acids-bases-salts', '10/science/acids-bases-salts.pdf'),
  ('Class 10 Science: Life Processes — Formulas & Important Questions', 10, 'science-10', 'life-processes', '10/science/life-processes.pdf'),
  ('Class 10 Science: Light, Reflection and Refraction — Formulas & Important Questions', 10, 'science-10', 'light', '10/science/light.pdf'),
  ('Class 10 Science: Electricity — Formulas & Important Questions', 10, 'science-10', 'electricity', '10/science/electricity.pdf'),

  -- Class 10 Social Science (4 chapters)
  ('Class 10 Social Science: Nationalism in India — Timeline & Important Questions', 10, 'social-science-10', 'nationalism-india', '10/social-science/nationalism-india.pdf'),
  ('Class 10 Social Science: Resources and Development — Key Rules & Important Questions', 10, 'social-science-10', 'resources-development', '10/social-science/resources-development.pdf'),
  ('Class 10 Social Science: Power Sharing — Key Rules & Important Questions', 10, 'social-science-10', 'power-sharing', '10/social-science/power-sharing.pdf'),
  ('Class 10 Social Science: Development — Formulas & Important Questions', 10, 'social-science-10', 'development-economics', '10/social-science/development-economics.pdf'),

  -- Class 10 English (2 chapters)
  ('Class 10 English: Reading and Grammar — Rules & Important Questions', 10, 'english-10', 'reading-grammar-10', '10/english/reading-grammar-10.pdf'),
  ('Class 10 English: First Flight Prose and Poetry — Themes & Important Questions', 10, 'english-10', 'first-flight-10', '10/english/first-flight-10.pdf'),

  -- Class 12 Mathematics (4 chapters)
  ('Class 12 Mathematics: Relations and Functions — Formulas & Important Questions', 12, 'maths-12', 'relations-functions', '12/mathematics/relations-functions.pdf'),
  ('Class 12 Mathematics: Matrices and Determinants — Formulas & Important Questions', 12, 'maths-12', 'matrices-determinants', '12/mathematics/matrices-determinants.pdf'),
  ('Class 12 Mathematics: Continuity and Differentiability — Formulas & Important Questions', 12, 'maths-12', 'calculus-continuity', '12/mathematics/calculus-continuity.pdf'),
  ('Class 12 Mathematics: Integrals — Formulas & Important Questions', 12, 'maths-12', 'integrals', '12/mathematics/integrals.pdf'),

  -- Class 12 Physics (3 chapters)
  ('Class 12 Physics: Electric Charges and Fields — Formulas & Important Questions', 12, 'physics-12', 'electrostatics', '12/physics/electrostatics.pdf'),
  ('Class 12 Physics: Current Electricity — Formulas & Important Questions', 12, 'physics-12', 'current-electricity', '12/physics/current-electricity.pdf'),
  ('Class 12 Physics: Ray Optics and Optical Instruments — Formulas & Important Questions', 12, 'physics-12', 'ray-optics', '12/physics/ray-optics.pdf'),

  -- Class 12 Chemistry (3 chapters)
  ('Class 12 Chemistry: Solutions — Formulas & Important Questions', 12, 'chemistry-12', 'solutions-12', '12/chemistry/solutions-12.pdf'),
  ('Class 12 Chemistry: Electrochemistry — Formulas & Important Questions', 12, 'chemistry-12', 'electrochemistry', '12/chemistry/electrochemistry.pdf'),
  ('Class 12 Chemistry: Chemical Kinetics — Formulas & Important Questions', 12, 'chemistry-12', 'chemical-kinetics', '12/chemistry/chemical-kinetics.pdf')
ON CONFLICT (chapter_id) DO UPDATE SET
  title = EXCLUDED.title,
  class_level = EXCLUDED.class_level,
  subject_id = EXCLUDED.subject_id,
  storage_path = EXCLUDED.storage_path;
