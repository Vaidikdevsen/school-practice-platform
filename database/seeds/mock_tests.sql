-- Seed data for Mock Tests, Revision Tests, Questions, Confidential Answer Keys, and Daily Questions.
-- Uses deterministic UUIDs so running this seed file multiple times is safe and idempotent.

-- 1. Ensure all subjects and chapters exist (in case subjects_and_chapters.sql ran before new subjects were added)
INSERT INTO public.subjects (id, class_level, name) VALUES
    ('maths-10', 10, 'Maths'),
    ('science-10', 10, 'Science'),
    ('social-science-10', 10, 'Social Science'),
    ('english-10', 10, 'English'),
    ('maths-12', 12, 'Mathematics'),
    ('physics-12', 12, 'Physics'),
    ('chemistry-12', 12, 'Chemistry')
ON CONFLICT (id) DO UPDATE SET
    class_level = EXCLUDED.class_level,
    name = EXCLUDED.name;

INSERT INTO public.chapters (id, subject_id, name, display_order) VALUES
    ('linear-equations', 'maths-10', 'Linear equations', 1),
    ('arithmetic-progressions', 'maths-10', 'Arithmetic progressions', 2),
    ('quadratic-equations', 'maths-10', 'Quadratic equations', 3),
    ('triangles', 'maths-10', 'Triangles', 4),
    ('trigonometry', 'maths-10', 'Introduction to trigonometry', 5),
    ('statistics-10', 'maths-10', 'Statistics and probability', 6),
    ('chemical-reactions', 'science-10', 'Chemical reactions and equations', 1),
    ('acids-bases-salts', 'science-10', 'Acids, bases and salts', 2),
    ('life-processes', 'science-10', 'Life processes', 3),
    ('light', 'science-10', 'Light, reflection and refraction', 4),
    ('electricity', 'science-10', 'Electricity', 5),
    ('nationalism-india', 'social-science-10', 'Nationalism in India', 1),
    ('resources-development', 'social-science-10', 'Resources and development', 2),
    ('power-sharing', 'social-science-10', 'Power sharing', 3),
    ('development-economics', 'social-science-10', 'Development', 4),
    ('reading-grammar-10', 'english-10', 'Reading and grammar', 1),
    ('first-flight-10', 'english-10', 'First Flight prose and poetry', 2),
    ('relations-functions', 'maths-12', 'Relations and functions', 1),
    ('matrices-determinants', 'maths-12', 'Matrices and determinants', 2),
    ('calculus-continuity', 'maths-12', 'Continuity and differentiability', 3),
    ('integrals', 'maths-12', 'Integrals', 4),
    ('electrostatics', 'physics-12', 'Electric charges and fields', 1),
    ('current-electricity', 'physics-12', 'Current electricity', 2),
    ('ray-optics', 'physics-12', 'Ray optics and optical instruments', 3),
    ('solutions-12', 'chemistry-12', 'Solutions', 1),
    ('electrochemistry', 'chemistry-12', 'Electrochemistry', 2),
    ('chemical-kinetics', 'chemistry-12', 'Chemical kinetics', 3)
ON CONFLICT (id) DO UPDATE SET
    subject_id = EXCLUDED.subject_id,
    name = EXCLUDED.name,
    display_order = EXCLUDED.display_order;

-- 2. Seed Questions (public columns only; answer keys live in public.question_answers)
INSERT INTO public.questions (
    id, class_level, subject_id, chapter_id, type, text, marks, options, source_year, source_label
) VALUES
    -- ===================== CLASS 10 MATHS: SET 1 (Algebra & AP) =====================
    ('10000000-0000-4000-8000-000000000101', 10, 'maths-10', 'linear-equations', 'mcq',
     'If 2x + 6 = 14, what is x?', 1, '["3", "4", "5", "8"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000102', 10, 'maths-10', 'linear-equations', 'mcq',
     'If 3x - 5 = 16, what is x?', 1, '["5", "6", "7", "8"]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000103', 10, 'maths-10', 'arithmetic-progressions', 'mcq',
     'The sum of the first 10 terms of the AP 2, 5, 8, 11, ... is', 2, '["155", "145", "135", "165"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000104', 10, 'maths-10', 'arithmetic-progressions', 'mcq',
     'What is the 10th term of the AP 3, 7, 11, ...?', 1, '["36", "39", "43", "40"]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000105', 10, 'maths-10', 'quadratic-equations', 'mcq',
     'What are the roots of x^2 - 5x + 6 = 0?', 2, '["2 and 3", "-2 and -3", "1 and 6", "-1 and -6"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000106', 10, 'maths-10', 'quadratic-equations', 'mcq',
     'What is the discriminant of x^2 + 4x + 4 = 0?', 1, '["0", "4", "8", "16"]'::jsonb, 2023, 'verified-pyq'),

    -- ===================== CLASS 10 MATHS: SET 2 (Geometry, Trig & Stats) =====================
    ('10000000-0000-4000-8000-000000000107', 10, 'maths-10', 'triangles', 'mcq',
     'Two triangles are similar if their corresponding angles are equal and their corresponding sides are:', 1,
     '["Equal", "Proportional", "Perpendicular", "Complementary"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000108', 10, 'maths-10', 'triangles', 'mcq',
     'In triangle ABC, DE is parallel to BC with AD = 2 cm, DB = 3 cm, and AE = 4 cm. What is EC?', 2,
     '["5 cm", "6 cm", "8 cm", "4.5 cm"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000109', 10, 'maths-10', 'trigonometry', 'mcq',
     'What is the value of sin^2(30°) + cos^2(30°)?', 1,
     '["0", "1/2", "1", "3/4"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000110', 10, 'maths-10', 'trigonometry', 'mcq',
     'If tan(A) = 3/4 for an acute angle A, what is sin(A)?', 2,
     '["3/5", "4/5", "5/3", "3/7"]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000111', 10, 'maths-10', 'statistics-10', 'mcq',
     'What is the empirical relationship between Mean, Median, and Mode?', 1,
     '["Mode = 3 Median - 2 Mean", "Mode = 2 Median - 3 Mean", "Median = 3 Mode - 2 Mean", "Mean = 3 Median - 2 Mode"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000112', 10, 'maths-10', 'statistics-10', 'short-answer',
     'State the Basic Proportionality Theorem (Thales Theorem) in one sentence.', 2,
     '[]'::jsonb, 2023, 'verified-pyq'),

    -- ===================== CLASS 10 SCIENCE: SET 1 (Biology & Light) =====================
    ('10000000-0000-4000-8000-000000000201', 10, 'science-10', 'life-processes', 'mcq',
     'Which process do plants use to make food using sunlight?', 1,
     '["Photosynthesis", "Respiration", "Transpiration", "Digestion"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000202', 10, 'science-10', 'life-processes', 'mcq',
     'In humans, which organ absorbs most of the digested food?', 1,
     '["Stomach", "Small intestine", "Large intestine", "Liver"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000203', 10, 'science-10', 'life-processes', 'short-answer',
     'Name the green pigment in plants that captures sunlight.', 2,
     '[]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000204', 10, 'science-10', 'light', 'mcq',
     'According to the law of reflection, the angle of incidence is equal to the angle of', 1,
     '["Reflection", "Refraction", "Deviation", "Emergence"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000205', 10, 'science-10', 'light', 'mcq',
     'What is the SI unit of the power of a lens?', 1,
     '["Metre", "Dioptre", "Watt", "Newton"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000206', 10, 'science-10', 'light', 'short-answer',
     'State the law of reflection in one line.', 2,
     '[]'::jsonb, 2023, 'verified-pyq'),

    -- ===================== CLASS 10 SCIENCE: SET 2 (Chemistry & Electricity) =====================
    ('10000000-0000-4000-8000-000000000207', 10, 'science-10', 'chemical-reactions', 'mcq',
     'What type of chemical reaction occurs when calcium carbonate is heated to form calcium oxide and carbon dioxide?', 1,
     '["Combination reaction", "Thermal decomposition", "Displacement reaction", "Double displacement"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000208', 10, 'science-10', 'acids-bases-salts', 'mcq',
     'A solution turns red litmus paper blue. Its pH is most likely to be:', 1,
     '["1", "4", "5", "10"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000209', 10, 'science-10', 'acids-bases-salts', 'mcq',
     'What is the chemical name of baking soda?', 1,
     '["Sodium carbonate", "Sodium hydrogen carbonate", "Calcium oxychloride", "Sodium hydroxide"]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000210', 10, 'science-10', 'electricity', 'mcq',
     'Two resistors of 4 ohm and 8 ohm are connected in series across a 12 V battery. What is the total current in the circuit?', 2,
     '["1 A", "2 A", "3 A", "0.5 A"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000211', 10, 'science-10', 'electricity', 'mcq',
     'Which instrument is used to measure electric current in a circuit?', 1,
     '["Voltmeter", "Ammeter", "Galvanometer", "Rheostat"]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000212', 10, 'science-10', 'electricity', 'short-answer',
     'State Ohm''s law.', 2,
     '[]'::jsonb, 2023, 'verified-pyq'),

    -- ===================== CLASS 10 SOCIAL SCIENCE =====================
    ('10000000-0000-4000-8000-000000000301', 10, 'social-science-10', 'nationalism-india', 'mcq',
     'In which year did Mahatma Gandhi launch the Non-Cooperation Movement?', 1,
     '["1915", "1919", "1920", "1930"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000302', 10, 'social-science-10', 'resources-development', 'mcq',
     'Which soil is also known as Regur soil and is ideal for growing cotton?', 1,
     '["Alluvial soil", "Black soil", "Red soil", "Laterite soil"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000303', 10, 'social-science-10', 'power-sharing', 'mcq',
     'The division of power between higher and lower levels of government (Union, State, Local) is called:', 1,
     '["Horizontal distribution", "Vertical division of power", "Community government", "Coalition government"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000304', 10, 'social-science-10', 'development-economics', 'mcq',
     'Which criterion is used by the World Bank in its World Development Reports to classify countries?', 2,
     '["Literacy rate", "Per capita income", "Infant mortality rate", "Gross enrolment ratio"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000305', 10, 'social-science-10', 'power-sharing', 'short-answer',
     'Why is power sharing desirable in a democracy? Give one key reason.', 2,
     '[]'::jsonb, 2022, 'sample'),

    -- ===================== CLASS 10 ENGLISH =====================
    ('10000000-0000-4000-8000-000000000401', 10, 'english-10', 'reading-grammar-10', 'mcq',
     'Choose the correct verb form: "Neither the teacher nor the students ___ present at the meeting yesterday."', 1,
     '["was", "were", "is", "has been"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000402', 10, 'english-10', 'reading-grammar-10', 'mcq',
     'Convert to reported speech: Riya said, "I am revising for my board exam."', 1,
     '["Riya said that she was revising for her board exam.", "Riya said that she is revising for her board exam.", "Riya told that I was revising for my board exam.", "Riya said she will revise for her board exam."]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000403', 10, 'english-10', 'first-flight-10', 'mcq',
     'In "A Letter to God", what did Lencho compare the large raindrops to?', 1,
     '["Silver pearls", "New coins", "White hailstones", "Diamonds"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000404', 10, 'english-10', 'first-flight-10', 'short-answer',
     'In Robert Frost''s poem "Dust of Snow", how does the dust of snow affect the poet?', 2,
     '[]'::jsonb, 2023, 'verified-pyq'),

    -- ===================== CLASS 12 MATHEMATICS =====================
    ('10000000-0000-4000-8000-000000000501', 12, 'maths-12', 'relations-functions', 'mcq',
     'A relation R on a set A is called an equivalence relation if and only if it is:', 1,
     '["Reflexive and symmetric only", "Symmetric and transitive only", "Reflexive, symmetric, and transitive", "One-one and onto"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000502', 12, 'maths-12', 'matrices-determinants', 'mcq',
     'If A is a 3x3 matrix such that |A| = 5, what is the value of |2A|?', 2,
     '["10", "20", "40", "15"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000503', 12, 'maths-12', 'matrices-determinants', 'mcq',
     'A square matrix A is invertible if and only if:', 1,
     '["|A| = 0", "|A| != 0 (non-singular)", "A is symmetric", "A is a diagonal matrix"]'::jsonb, 2022, 'sample'),
    ('10000000-0000-4000-8000-000000000504', 12, 'maths-12', 'calculus-continuity', 'mcq',
     'What is the derivative of sin(x^2) with respect to x?', 1,
     '["cos(x^2)", "2x cos(x^2)", "-2x cos(x^2)", "2 sin(x) cos(x)"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000505', 12, 'maths-12', 'integrals', 'mcq',
     'What is the value of the definite integral of 2x dx from x = 0 to x = 3?', 2,
     '["3", "6", "9", "18"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000506', 12, 'maths-12', 'calculus-continuity', 'short-answer',
     'State the relationship between differentiability and continuity for a real-valued function.', 2,
     '[]'::jsonb, 2022, 'sample'),

    -- ===================== CLASS 12 PHYSICS =====================
    ('10000000-0000-4000-8000-000000000601', 12, 'physics-12', 'electrostatics', 'mcq',
     'According to Gauss''s law, the total electric flux through a closed surface enclosing a charge q is:', 1,
     '["q * epsilon_0", "q / epsilon_0", "Zero", "q / (4 * pi * epsilon_0)"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000602', 12, 'physics-12', 'electrostatics', 'mcq',
     'The SI unit of electric dipole moment is:', 1,
     '["Newton per coulomb", "Coulomb-metre (C m)", "Volt per metre", "Joule per coulomb"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000603', 12, 'physics-12', 'current-electricity', 'mcq',
     'Kirchhoff''s first rule (junction rule) at any circuit node is based on the conservation of:', 1,
     '["Energy", "Electric charge", "Linear momentum", "Angular momentum"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000604', 12, 'physics-12', 'ray-optics', 'mcq',
     'Which phenomenon is responsible for the transmission of light signals through an optical fibre?', 2,
     '["Diffraction", "Polarisation", "Total internal reflection", "Dispersion"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000605', 12, 'physics-12', 'ray-optics', 'short-answer',
     'State the two essential conditions required for total internal reflection of light.', 2,
     '[]'::jsonb, 2023, 'verified-pyq'),

    -- ===================== CLASS 12 CHEMISTRY =====================
    ('10000000-0000-4000-8000-000000000701', 12, 'chemistry-12', 'solutions-12', 'mcq',
     'Which of the following concentration terms is independent of temperature?', 1,
     '["Molarity", "Molality", "Normality", "Volume percentage"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000702', 12, 'chemistry-12', 'solutions-12', 'mcq',
     'Colligative properties of a dilute solution depend upon:', 1,
     '["The chemical nature of the solute", "The number of solute particles relative to solvent particles", "The colour of the solution", "The catalyst added"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000703', 12, 'chemistry-12', 'electrochemistry', 'mcq',
     'In a galvanic (voltaic) cell, oxidation takes place at the:', 1,
     '["Anode (negative electrode)", "Cathode (positive electrode)", "Salt bridge", "Voltmeter"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000704', 12, 'chemistry-12', 'chemical-kinetics', 'mcq',
     'For a first-order reaction, the half-life period (t_1/2) is:', 2,
     '["Directly proportional to initial concentration", "Inversely proportional to initial concentration", "Independent of initial concentration", "Proportional to the square of initial concentration"]'::jsonb, 2023, 'verified-pyq'),
    ('10000000-0000-4000-8000-000000000705', 12, 'chemistry-12', 'electrochemistry', 'short-answer',
     'State Kohlrausch''s law of independent migration of ions.', 2,
     '[]'::jsonb, 2023, 'verified-pyq')
ON CONFLICT (id) DO UPDATE SET
    class_level = EXCLUDED.class_level,
    subject_id = EXCLUDED.subject_id,
    chapter_id = EXCLUDED.chapter_id,
    type = EXCLUDED.type,
    text = EXCLUDED.text,
    marks = EXCLUDED.marks,
    options = EXCLUDED.options,
    source_year = EXCLUDED.source_year,
    source_label = EXCLUDED.source_label;

-- 3. Seed Confidential Answer Keys (public.question_answers)
INSERT INTO public.question_answers (
    question_id, correct_option_index, keywords, sample_answer, explanation
) VALUES
    -- Class 10 Maths Set 1
    ('10000000-0000-4000-8000-000000000101', 1, '[]'::jsonb, NULL,
     'Subtract 6 from both sides to get 2x = 8, so x = 4.'),
    ('10000000-0000-4000-8000-000000000102', 2, '[]'::jsonb, NULL,
     'Add 5 to both sides to get 3x = 21, so x = 7.'),
    ('10000000-0000-4000-8000-000000000103', 0, '[]'::jsonb, NULL,
     'Sn = n/2 x (2a + (n - 1)d) = 5 x (4 + 27) = 155.'),
    ('10000000-0000-4000-8000-000000000104', 1, '[]'::jsonb, NULL,
     'an = a + (n - 1)d = 3 + 9 x 4 = 39.'),
    ('10000000-0000-4000-8000-000000000105', 0, '[]'::jsonb, NULL,
     'Factorise as (x - 2)(x - 3) = 0, so x = 2 or x = 3.'),
    ('10000000-0000-4000-8000-000000000106', 0, '[]'::jsonb, NULL,
     'b^2 - 4ac = 16 - 16 = 0, so the roots are real and equal.'),

    -- Class 10 Maths Set 2
    ('10000000-0000-4000-8000-000000000107', 1, '[]'::jsonb, NULL,
     'Two triangles are similar when corresponding angles are equal and corresponding sides are in the same ratio (proportional).'),
    ('10000000-0000-4000-8000-000000000108', 1, '[]'::jsonb, NULL,
     'By Basic Proportionality Theorem, AD/DB = AE/EC, so 2/3 = 4/EC, giving EC = 6 cm.'),
    ('10000000-0000-4000-8000-000000000109', 2, '[]'::jsonb, NULL,
     'By the fundamental trigonometric identity sin^2(theta) + cos^2(theta) = 1 for any angle theta.'),
    ('10000000-0000-4000-8000-000000000110', 0, '[]'::jsonb, NULL,
     'Opposite = 3k, Adjacent = 4k, so Hypotenuse = 5k by Pythagoras theorem. Therefore sin(A) = 3/5.'),
    ('10000000-0000-4000-8000-000000000111', 0, '[]'::jsonb, NULL,
     'The empirical formula connecting the three measures of central tendency is Mode = 3 Median - 2 Mean.'),
    ('10000000-0000-4000-8000-000000000112', NULL, '["parallel", "ratio"]'::jsonb,
     'If a line is drawn parallel to one side of a triangle to intersect the other two sides in distinct points, the other two sides are divided in the same ratio.',
     'Known as Thales Theorem: DE || BC implies AD/DB = AE/EC.'),

    -- Class 10 Science Set 1
    ('10000000-0000-4000-8000-000000000201', 0, '[]'::jsonb, NULL,
     'In photosynthesis, plants turn carbon dioxide and water into glucose using sunlight and chlorophyll.'),
    ('10000000-0000-4000-8000-000000000202', 1, '[]'::jsonb, NULL,
     'The small intestine has finger-like projections called villi that absorb digested food into the blood.'),
    ('10000000-0000-4000-8000-000000000203', NULL, '["chlorophyll"]'::jsonb,
     'Chlorophyll',
     'Chlorophyll in the chloroplasts absorbs light energy for photosynthesis.'),
    ('10000000-0000-4000-8000-000000000204', 0, '[]'::jsonb, NULL,
     'The angle of incidence always equals the angle of reflection.'),
    ('10000000-0000-4000-8000-000000000205', 1, '[]'::jsonb, NULL,
     'Power is the reciprocal of focal length in metres, measured in dioptres (D).'),
    ('10000000-0000-4000-8000-000000000206', NULL, '["angle of incidence", "angle of reflection"]'::jsonb,
     'The angle of incidence is equal to the angle of reflection.',
     'Also, the incident ray, reflected ray and normal at the point of incidence all lie in the same plane.'),

    -- Class 10 Science Set 2
    ('10000000-0000-4000-8000-000000000207', 1, '[]'::jsonb, NULL,
     'CaCO3 breaks down on heating into CaO and CO2, which is a thermal decomposition reaction.'),
    ('10000000-0000-4000-8000-000000000208', 3, '[]'::jsonb, NULL,
     'Bases turn red litmus blue and have a pH greater than 7, so 10 is the correct option.'),
    ('10000000-0000-4000-8000-000000000209', 1, '[]'::jsonb, NULL,
     'Baking soda is sodium hydrogen carbonate (sodium bicarbonate, NaHCO3).'),
    ('10000000-0000-4000-8000-000000000210', 0, '[]'::jsonb, NULL,
     'Total series resistance R = 4 + 8 = 12 ohm. By Ohm''s law, I = V / R = 12 / 12 = 1 A.'),
    ('10000000-0000-4000-8000-000000000211', 1, '[]'::jsonb, NULL,
     'An ammeter measures electric current and is always connected in series in a circuit.'),
    ('10000000-0000-4000-8000-000000000212', NULL, '["potential difference", "current"]'::jsonb,
     'At constant temperature, the potential difference across a conductor is directly proportional to the current flowing through it (V = IR).',
     'Ohm''s law gives V = I x R, where R is the resistance of the conductor.'),

    -- Class 10 Social Science
    ('10000000-0000-4000-8000-000000000301', 2, '[]'::jsonb, NULL,
     'The Non-Cooperation Movement was launched in 1920 and adopted at the Nagpur session of the Congress.'),
    ('10000000-0000-4000-8000-000000000302', 1, '[]'::jsonb, NULL,
     'Black soil (Regur soil) retains moisture well and is ideal for growing cotton in the Deccan plateau.'),
    ('10000000-0000-4000-8000-000000000303', 1, '[]'::jsonb, NULL,
     'Sharing of power among governments at different levels (Union, State, Local) is vertical division of power (federalism).'),
    ('10000000-0000-4000-8000-000000000304', 1, '[]'::jsonb, NULL,
     'The World Bank classifies countries into income groups using per capita income (average income).'),
    ('10000000-0000-4000-8000-000000000305', NULL, '["conflict", "social"]'::jsonb,
     'Power sharing helps reduce the possibility of conflict between social groups and ensures political stability.',
     'Prudential reason: reduces conflict between social groups; moral reason: it is the very spirit of democracy.'),

    -- Class 10 English
    ('10000000-0000-4000-8000-000000000401', 1, '[]'::jsonb, NULL,
     'With "neither...nor", the verb agrees with the closer subject ("the students", plural), so "were" is correct.'),
    ('10000000-0000-4000-8000-000000000402', 0, '[]'::jsonb, NULL,
     'Present continuous ("am revising") shifts to past continuous ("was revising") and pronouns shift to third person.'),
    ('10000000-0000-4000-8000-000000000403', 1, '[]'::jsonb, NULL,
     'Lencho compared the big drops of rain to ten-cent pieces and the little ones to five-cent coins.'),
    ('10000000-0000-4000-8000-000000000404', NULL, '["mood", "day"]'::jsonb,
     'The dust of snow changed the poet''s sad mood and saved the rest of his day from being wasted in regret.',
     'A simple natural moment uplifted the poet''s spirits and changed his mood.'),

    -- Class 12 Mathematics
    ('10000000-0000-4000-8000-000000000501', 2, '[]'::jsonb, NULL,
     'By definition, an equivalence relation must be reflexive, symmetric, and transitive.'),
    ('10000000-0000-4000-8000-000000000502', 2, '[]'::jsonb, NULL,
     'For an n x n matrix A, |kA| = k^n |A|. Since n = 3 and k = 2, |2A| = 2^3 x 5 = 8 x 5 = 40.'),
    ('10000000-0000-4000-8000-000000000503', 1, '[]'::jsonb, NULL,
     'A square matrix A has an inverse A^-1 if and only if it is non-singular, i.e., |A| != 0.'),
    ('10000000-0000-4000-8000-000000000504', 1, '[]'::jsonb, NULL,
     'By the chain rule, d/dx[sin(x^2)] = cos(x^2) * d/dx(x^2) = 2x cos(x^2).'),
    ('10000000-0000-4000-8000-000000000505', 2, '[]'::jsonb, NULL,
     'The antiderivative of 2x is x^2. Evaluating from 0 to 3 gives 3^2 - 0^2 = 9.'),
    ('10000000-0000-4000-8000-000000000506', NULL, '["differentiable", "continuous"]'::jsonb,
     'Every differentiable function is continuous, but a continuous function is not necessarily differentiable.',
     'For example, f(x) = |x| is continuous at x = 0 but not differentiable at x = 0.'),

    -- Class 12 Physics
    ('10000000-0000-4000-8000-000000000601', 1, '[]'::jsonb, NULL,
     'Gauss''s law states that the net electric flux through any closed surface is 1/epsilon_0 times the net enclosed charge (q / epsilon_0).'),
    ('10000000-0000-4000-8000-000000000602', 1, '[]'::jsonb, NULL,
     'Dipole moment p = q x 2a, so its SI unit is coulomb-metre (C m).'),
    ('10000000-0000-4000-8000-000000000603', 1, '[]'::jsonb, NULL,
     'Kirchhoff''s junction rule states that the sum of currents entering a junction equals the sum of currents leaving it, reflecting conservation of electric charge.'),
    ('10000000-0000-4000-8000-000000000604', 2, '[]'::jsonb, NULL,
     'Optical fibres guide light from one end to the other through repeated total internal reflection.'),
    ('10000000-0000-4000-8000-000000000605', NULL, '["denser", "critical angle"]'::jsonb,
     'Light must travel from an optically denser medium to a rarer medium, and the angle of incidence must be greater than the critical angle.',
     'Both conditions must hold simultaneously for total internal reflection to take place.'),

    -- Class 12 Chemistry
    ('10000000-0000-4000-8000-000000000701', 1, '[]'::jsonb, NULL,
     'Molality depends on the mass of solvent (kg) rather than volume, so it does not change with temperature.'),
    ('10000000-0000-4000-8000-000000000702', 1, '[]'::jsonb, NULL,
     'Colligative properties depend solely on the number of solute particles present in the solution, not their chemical identity.'),
    ('10000000-0000-4000-8000-000000000703', 0, '[]'::jsonb, NULL,
     'In a galvanic cell, oxidation always occurs at the anode, which carries a negative potential with respect to the solution.'),
    ('10000000-0000-4000-8000-000000000704', 2, '[]'::jsonb, NULL,
     'For a first-order reaction, t_1/2 = 0.693 / k, which is completely independent of the initial concentration of the reactant.'),
    ('10000000-0000-4000-8000-000000000705', NULL, '["limiting molar conductivity", "ions"]'::jsonb,
     'The limiting molar conductivity of an electrolyte can be represented as the sum of the individual contributions of the anion and cation of the electrolyte.',
     'At infinite dilution, each ion migrates independently of its counter-ion and makes its own definite contribution to the total molar conductivity.')
ON CONFLICT (question_id) DO UPDATE SET
    correct_option_index = EXCLUDED.correct_option_index,
    keywords = EXCLUDED.keywords,
    sample_answer = EXCLUDED.sample_answer,
    explanation = EXCLUDED.explanation;

-- 4. Seed Mock Tests and Revision Tests (public.tests)
INSERT INTO public.tests (
    id, title, class_level, subject_id, type, duration_minutes, is_published
) VALUES
    -- Class 10 Mock Tests
    ('11111111-1111-4111-8111-111111111101', 'Maths Mock Test 1: Algebra & AP', 10, 'maths-10', 'mock', 15, true),
    ('11111111-1111-4111-8111-111111111102', 'Maths Mock Test 2: Geometry, Trig & Statistics', 10, 'maths-10', 'mock', 20, true),
    ('11111111-1111-4111-8111-111111111103', 'Science Mock Test 1: Life Processes & Light', 10, 'science-10', 'mock', 15, true),
    ('11111111-1111-4111-8111-111111111104', 'Science Mock Test 2: Chemistry & Electricity', 10, 'science-10', 'mock', 20, true),
    ('11111111-1111-4111-8111-111111111105', 'Social Science Mock Test 1: Board Prep', 10, 'social-science-10', 'mock', 15, true),
    ('11111111-1111-4111-8111-111111111106', 'English Mock Test 1: Grammar & First Flight', 10, 'english-10', 'mock', 15, true),

    -- Class 10 Revision Tests
    ('11111111-1111-4111-8111-111111111107', 'Quadratic Equations & AP Quick Check', 10, 'maths-10', 'revision', 10, true),
    ('11111111-1111-4111-8111-111111111108', 'Light & Electricity Rapid Revision', 10, 'science-10', 'revision', 10, true),

    -- Class 12 Mock Tests
    ('11111111-1111-4111-8111-111111111201', 'Mathematics Mock Test 1: Calculus & Matrices', 12, 'maths-12', 'mock', 20, true),
    ('11111111-1111-4111-8111-111111111202', 'Physics Mock Test 1: Electromagnetism & Optics', 12, 'physics-12', 'mock', 20, true),
    ('11111111-1111-4111-8111-111111111203', 'Chemistry Mock Test 1: Physical Chemistry', 12, 'chemistry-12', 'mock', 15, true),

    -- Class 12 Revision Tests
    ('11111111-1111-4111-8111-111111111204', 'Calculus & Integrals Quick Check', 12, 'maths-12', 'revision', 10, true),
    ('11111111-1111-4111-8111-111111111205', 'Electrostatics & Optics Quick Check', 12, 'physics-12', 'revision', 10, true)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    class_level = EXCLUDED.class_level,
    subject_id = EXCLUDED.subject_id,
    type = EXCLUDED.type,
    duration_minutes = EXCLUDED.duration_minutes,
    is_published = EXCLUDED.is_published;

-- 5. Link Questions to Tests (public.test_questions)
INSERT INTO public.test_questions (test_id, question_id, question_order) VALUES
    -- Class 10 Maths Mock Test 1
    ('11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000101', 1),
    ('11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000102', 2),
    ('11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000103', 3),
    ('11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000104', 4),
    ('11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000105', 5),
    ('11111111-1111-4111-8111-111111111101', '10000000-0000-4000-8000-000000000106', 6),

    -- Class 10 Maths Mock Test 2
    ('11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000107', 1),
    ('11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000108', 2),
    ('11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000109', 3),
    ('11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000110', 4),
    ('11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000111', 5),
    ('11111111-1111-4111-8111-111111111102', '10000000-0000-4000-8000-000000000112', 6),

    -- Class 10 Science Mock Test 1
    ('11111111-1111-4111-8111-111111111103', '10000000-0000-4000-8000-000000000201', 1),
    ('11111111-1111-4111-8111-111111111103', '10000000-0000-4000-8000-000000000202', 2),
    ('11111111-1111-4111-8111-111111111103', '10000000-0000-4000-8000-000000000203', 3),
    ('11111111-1111-4111-8111-111111111103', '10000000-0000-4000-8000-000000000204', 4),
    ('11111111-1111-4111-8111-111111111103', '10000000-0000-4000-8000-000000000205', 5),
    ('11111111-1111-4111-8111-111111111103', '10000000-0000-4000-8000-000000000206', 6),

    -- Class 10 Science Mock Test 2
    ('11111111-1111-4111-8111-111111111104', '10000000-0000-4000-8000-000000000207', 1),
    ('11111111-1111-4111-8111-111111111104', '10000000-0000-4000-8000-000000000208', 2),
    ('11111111-1111-4111-8111-111111111104', '10000000-0000-4000-8000-000000000209', 3),
    ('11111111-1111-4111-8111-111111111104', '10000000-0000-4000-8000-000000000210', 4),
    ('11111111-1111-4111-8111-111111111104', '10000000-0000-4000-8000-000000000211', 5),
    ('11111111-1111-4111-8111-111111111104', '10000000-0000-4000-8000-000000000212', 6),

    -- Class 10 Social Science Mock Test 1
    ('11111111-1111-4111-8111-111111111105', '10000000-0000-4000-8000-000000000301', 1),
    ('11111111-1111-4111-8111-111111111105', '10000000-0000-4000-8000-000000000302', 2),
    ('11111111-1111-4111-8111-111111111105', '10000000-0000-4000-8000-000000000303', 3),
    ('11111111-1111-4111-8111-111111111105', '10000000-0000-4000-8000-000000000304', 4),
    ('11111111-1111-4111-8111-111111111105', '10000000-0000-4000-8000-000000000305', 5),

    -- Class 10 English Mock Test 1
    ('11111111-1111-4111-8111-111111111106', '10000000-0000-4000-8000-000000000401', 1),
    ('11111111-1111-4111-8111-111111111106', '10000000-0000-4000-8000-000000000402', 2),
    ('11111111-1111-4111-8111-111111111106', '10000000-0000-4000-8000-000000000403', 3),
    ('11111111-1111-4111-8111-111111111106', '10000000-0000-4000-8000-000000000404', 4),

    -- Class 10 Revision Test: Quadratic Equations & AP
    ('11111111-1111-4111-8111-111111111107', '10000000-0000-4000-8000-000000000103', 1),
    ('11111111-1111-4111-8111-111111111107', '10000000-0000-4000-8000-000000000104', 2),
    ('11111111-1111-4111-8111-111111111107', '10000000-0000-4000-8000-000000000105', 3),
    ('11111111-1111-4111-8111-111111111107', '10000000-0000-4000-8000-000000000106', 4),

    -- Class 10 Revision Test: Light & Electricity
    ('11111111-1111-4111-8111-111111111108', '10000000-0000-4000-8000-000000000204', 1),
    ('11111111-1111-4111-8111-111111111108', '10000000-0000-4000-8000-000000000205', 2),
    ('11111111-1111-4111-8111-111111111108', '10000000-0000-4000-8000-000000000210', 3),
    ('11111111-1111-4111-8111-111111111108', '10000000-0000-4000-8000-000000000212', 4),

    -- Class 12 Mathematics Mock Test 1
    ('11111111-1111-4111-8111-111111111201', '10000000-0000-4000-8000-000000000501', 1),
    ('11111111-1111-4111-8111-111111111201', '10000000-0000-4000-8000-000000000502', 2),
    ('11111111-1111-4111-8111-111111111201', '10000000-0000-4000-8000-000000000503', 3),
    ('11111111-1111-4111-8111-111111111201', '10000000-0000-4000-8000-000000000504', 4),
    ('11111111-1111-4111-8111-111111111201', '10000000-0000-4000-8000-000000000505', 5),
    ('11111111-1111-4111-8111-111111111201', '10000000-0000-4000-8000-000000000506', 6),

    -- Class 12 Physics Mock Test 1
    ('11111111-1111-4111-8111-111111111202', '10000000-0000-4000-8000-000000000601', 1),
    ('11111111-1111-4111-8111-111111111202', '10000000-0000-4000-8000-000000000602', 2),
    ('11111111-1111-4111-8111-111111111202', '10000000-0000-4000-8000-000000000603', 3),
    ('11111111-1111-4111-8111-111111111202', '10000000-0000-4000-8000-000000000604', 4),
    ('11111111-1111-4111-8111-111111111202', '10000000-0000-4000-8000-000000000605', 5),

    -- Class 12 Chemistry Mock Test 1
    ('11111111-1111-4111-8111-111111111203', '10000000-0000-4000-8000-000000000701', 1),
    ('11111111-1111-4111-8111-111111111203', '10000000-0000-4000-8000-000000000702', 2),
    ('11111111-1111-4111-8111-111111111203', '10000000-0000-4000-8000-000000000703', 3),
    ('11111111-1111-4111-8111-111111111203', '10000000-0000-4000-8000-000000000704', 4),
    ('11111111-1111-4111-8111-111111111203', '10000000-0000-4000-8000-000000000705', 5),

    -- Class 12 Revision Test: Calculus & Integrals
    ('11111111-1111-4111-8111-111111111204', '10000000-0000-4000-8000-000000000504', 1),
    ('11111111-1111-4111-8111-111111111204', '10000000-0000-4000-8000-000000000505', 2),
    ('11111111-1111-4111-8111-111111111204', '10000000-0000-4000-8000-000000000506', 3),

    -- Class 12 Revision Test: Electrostatics & Optics
    ('11111111-1111-4111-8111-111111111205', '10000000-0000-4000-8000-000000000601', 1),
    ('11111111-1111-4111-8111-111111111205', '10000000-0000-4000-8000-000000000604', 2),
    ('11111111-1111-4111-8111-111111111205', '10000000-0000-4000-8000-000000000605', 3)
ON CONFLICT (test_id, question_id) DO UPDATE SET
    question_order = EXCLUDED.question_order;

-- 6. Seed Daily Questions (public.daily_questions)
INSERT INTO public.daily_questions (
    id, class_level, date, question_text, chapter_id, concepts, needed_hits, sample_answer
) VALUES
    ('22222222-2222-4222-8222-222222222101', 10, CURRENT_DATE,
     'A healthy plant is kept in a dark room for several days and watered every day, but it slowly weakens and wilts. Explain why this happens.',
     'life-processes',
     '[["photosynthesis", "make food", "makes food", "food", "glucose", "starch"], ["light", "sunlight", "dark"], ["energy", "stored", "starve", "use up", "used up"]]'::jsonb,
     2,
     'Without light the plant cannot carry out photosynthesis, so it cannot make food. It slowly uses up its stored food and runs out of energy, so it weakens and wilts even though it has water.'),
    ('22222222-2222-4222-8222-222222222102', 12, CURRENT_DATE,
     'Why does light bend towards the normal when it travels from air into glass, and how is this related to total internal reflection?',
     'ray-optics',
     '[["slower", "speed", "decreases", "optically denser", "denser"], ["refraction", "bends", "normal"], ["critical angle", "total internal reflection"]]'::jsonb,
     2,
     'Glass is optically denser than air, so the speed of light decreases and the ray bends towards the normal (refraction). When light travels in the reverse direction from denser glass to rarer air above the critical angle, it undergoes total internal reflection.')
ON CONFLICT (class_level, date) DO UPDATE SET
    question_text = EXCLUDED.question_text,
    chapter_id = EXCLUDED.chapter_id,
    concepts = EXCLUDED.concepts,
    needed_hits = EXCLUDED.needed_hits,
    sample_answer = EXCLUDED.sample_answer;

-- 7. Seed sample test attempts and answers for any existing student profile (optional, safe if no profiles exist yet)
DO $$
DECLARE
    v_student_id UUID;
    v_attempt_1 UUID := '33333333-3333-4333-8333-333333333101';
    v_attempt_2 UUID := '33333333-3333-4333-8333-333333333102';
BEGIN
    SELECT id INTO v_student_id FROM public.profiles ORDER BY created_at ASC LIMIT 1;

    IF v_student_id IS NOT NULL THEN
        INSERT INTO public.test_attempts (
            id, student_id, test_id, earned_marks, total_marks, percentage,
            correct_count, incorrect_count, unanswered_count, topic_breakdown, submitted_at
        ) VALUES
        (
            v_attempt_1,
            v_student_id,
            '11111111-1111-4111-8111-111111111101',
            7, 8, 87.50,
            5, 1, 0,
            '[
                {"chapterId": "linear-equations", "name": "Linear equations", "earned": 2, "total": 2, "percentage": 100},
                {"chapterId": "arithmetic-progressions", "name": "Arithmetic progressions", "earned": 3, "total": 3, "percentage": 100},
                {"chapterId": "quadratic-equations", "name": "Quadratic equations", "earned": 2, "total": 3, "percentage": 67}
            ]'::jsonb,
            NOW() - INTERVAL '1 day'
        ),
        (
            v_attempt_2,
            v_student_id,
            '11111111-1111-4111-8111-111111111103',
            6, 8, 75.00,
            5, 1, 0,
            '[
                {"chapterId": "life-processes", "name": "Life processes", "earned": 4, "total": 4, "percentage": 100},
                {"chapterId": "light", "name": "Light, reflection and refraction", "earned": 2, "total": 4, "percentage": 50}
            ]'::jsonb,
            NOW() - INTERVAL '2 hours'
        )
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.attempt_answers (
            id, attempt_id, question_id, student_answer, is_correct, earned_marks
        ) VALUES
            ('44444444-4444-4444-8444-444444444101', v_attempt_1, '10000000-0000-4000-8000-000000000101', '4', true, 1),
            ('44444444-4444-4444-8444-444444444102', v_attempt_1, '10000000-0000-4000-8000-000000000102', '7', true, 1),
            ('44444444-4444-4444-8444-444444444103', v_attempt_1, '10000000-0000-4000-8000-000000000103', '155', true, 2),
            ('44444444-4444-4444-8444-444444444104', v_attempt_1, '10000000-0000-4000-8000-000000000104', '39', true, 1),
            ('44444444-4444-4444-8444-444444444105', v_attempt_1, '10000000-0000-4000-8000-000000000105', '2 and 3', true, 2),
            ('44444444-4444-4444-8444-444444444106', v_attempt_1, '10000000-0000-4000-8000-000000000106', '4', false, 0),

            ('44444444-4444-4444-8444-444444444201', v_attempt_2, '10000000-0000-4000-8000-000000000201', 'Photosynthesis', true, 1),
            ('44444444-4444-4444-8444-444444444202', v_attempt_2, '10000000-0000-4000-8000-000000000202', 'Small intestine', true, 1),
            ('44444444-4444-4444-8444-444444444203', v_attempt_2, '10000000-0000-4000-8000-000000000203', 'Chlorophyll', true, 2),
            ('44444444-4444-4444-8444-444444444204', v_attempt_2, '10000000-0000-4000-8000-000000000204', 'Reflection', true, 1),
            ('44444444-4444-4444-8444-444444444205', v_attempt_2, '10000000-0000-4000-8000-000000000205', 'Dioptre', true, 1),
            ('44444444-4444-4444-8444-444444444206', v_attempt_2, '10000000-0000-4000-8000-000000000206', 'Light bounces back from a mirror', false, 0)
        ON CONFLICT (id) DO NOTHING;
    END IF;
END $$;
