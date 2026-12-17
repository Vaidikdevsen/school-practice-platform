-- Complete CBSE Class 10 & 12 subjects and chapters seed so doubts.subject_id,
-- mock tests, revision sheets, and the Admin Curriculum Manager (/admin/curriculum)
-- have all core subjects and chapters out of the box. Safe to run more than once.

INSERT INTO public.subjects (id, class_level, name) VALUES
    ('maths-10', 10, 'Maths'),
    ('science-10', 10, 'Science'),
    ('social-science-10', 10, 'Social Science'),
    ('english-10', 10, 'English'),
    ('hindi-10', 10, 'Hindi'),
    ('ai-10', 10, 'AI'),
    ('maths-12', 12, 'Mathematics'),
    ('physics-12', 12, 'Physics'),
    ('chemistry-12', 12, 'Chemistry'),
    ('social-science-12', 12, 'Social Science'),
    ('english-12', 12, 'English'),
    ('hindi-12', 12, 'Hindi'),
    ('ai-12', 12, 'AI')
ON CONFLICT (id) DO UPDATE SET
    class_level = EXCLUDED.class_level,
    name = EXCLUDED.name;

INSERT INTO public.chapters (id, subject_id, name, display_order) VALUES
    -- Class 10 Maths
    ('linear-equations', 'maths-10', 'Linear equations', 1),
    ('arithmetic-progressions', 'maths-10', 'Arithmetic progressions', 2),
    ('quadratic-equations', 'maths-10', 'Quadratic equations', 3),
    ('triangles', 'maths-10', 'Triangles', 4),
    ('trigonometry', 'maths-10', 'Introduction to trigonometry', 5),
    ('statistics-10', 'maths-10', 'Statistics and probability', 6),
    -- Class 10 Science
    ('chemical-reactions', 'science-10', 'Chemical reactions and equations', 1),
    ('acids-bases-salts', 'science-10', 'Acids, bases and salts', 2),
    ('life-processes', 'science-10', 'Life processes', 3),
    ('light', 'science-10', 'Light, reflection and refraction', 4),
    ('electricity', 'science-10', 'Electricity', 5),
    -- Class 10 Social Science
    ('nationalism-india', 'social-science-10', 'Nationalism in India', 1),
    ('resources-development', 'social-science-10', 'Resources and development', 2),
    ('power-sharing', 'social-science-10', 'Power sharing', 3),
    ('development-economics', 'social-science-10', 'Development', 4),
    -- Class 10 English
    ('reading-grammar-10', 'english-10', 'Reading and grammar', 1),
    ('first-flight-10', 'english-10', 'First Flight prose and poetry', 2),
    -- Class 10 Hindi
    ('hindi-kritika-10', 'hindi-10', 'Kshitij & Kritika Gadya/Kavya', 1),
    ('hindi-vyakaran-10', 'hindi-10', 'Vyavaharik Vyakaran & Lekhan', 2),
    -- Class 10 AI
    ('ai-project-cycle-10', 'ai-10', 'AI Project Cycle & Ethics', 1),
    ('ai-nlp-cv-10', 'ai-10', 'Natural Language Processing & Evaluation', 2),
    -- Class 12 Mathematics
    ('relations-functions', 'maths-12', 'Relations and functions', 1),
    ('matrices-determinants', 'maths-12', 'Matrices and determinants', 2),
    ('calculus-continuity', 'maths-12', 'Continuity and differentiability', 3),
    ('integrals', 'maths-12', 'Integrals', 4),
    -- Class 12 Physics
    ('electrostatics', 'physics-12', 'Electric charges and fields', 1),
    ('current-electricity', 'physics-12', 'Current electricity', 2),
    ('ray-optics', 'physics-12', 'Ray optics and optical instruments', 3),
    -- Class 12 Chemistry
    ('solutions-12', 'chemistry-12', 'Solutions', 1),
    ('electrochemistry', 'chemistry-12', 'Electrochemistry', 2),
    ('chemical-kinetics', 'chemistry-12', 'Chemical kinetics', 3),
    -- Class 12 Social Science / English / Hindi / AI
    ('sst-contemporary-12', 'social-science-12', 'Contemporary World & Indian Politics', 1),
    ('english-flamingo-12', 'english-12', 'Flamingo & Vistas Core Literature', 1),
    ('hindi-aroh-12', 'hindi-12', 'Aroh, Vitan & Abhivyakti Aur Madhyam', 1),
    ('ai-capstone-12', 'ai-12', 'Capstone Project, Data Science & Neural Networks', 1)
ON CONFLICT (id) DO UPDATE SET
    subject_id = EXCLUDED.subject_id,
    name = EXCLUDED.name,
    display_order = EXCLUDED.display_order;
