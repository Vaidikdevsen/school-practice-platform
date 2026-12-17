/*
 * Lightweight Chapter-Wise Revision Sheet Metadata for Class 10 and Class 12.
 * Full sheet payloads live in `./revisionSheetsFull` and are loaded on-demand.
 */

export type FormulaCard = {
  label: string;
  expr: string;
  note: string;
};

export type KeyConcept = {
  title: string;
  detail: string;
};

export type ImportantQuestion = {
  tag: string;
  marks: number;
  question: string;
  solution: string;
};

export type ChapterRevisionSheet = {
  chapterSlug: string;
  chapterName: string;
  classLevel: 10 | 12;
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  subtitle: string;
  overview: string;
  formulas: FormulaCard[];
  tableTitle: string;
  tableHeaders: string[];
  tableRows: string[][];
  keyPoints: KeyConcept[];
  importantQuestions: ImportantQuestion[];
  examWatchOut: string;
  pdfUrl: string;
};

export type RevisionSheetMetadata = {
  id: string;
  title: string;
  subject: string;
  subjectId: string;
  subjectName: string;
  subjectSlug: string;
  chapter: string;
  chapterSlug: string;
  chapterName: string;
  classLevel: 10 | 12;
  summary: string;
  subtitle: string;
  pdfUrl: string;
};

export const REVISION_SHEET_METADATA: RevisionSheetMetadata[] = [
  {
    "id": "builtin-10-maths-linear-equations",
    "title": "Linear Equations Revision Sheet",
    "subject": "Maths",
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "chapter": "Linear Equations",
    "chapterSlug": "linear-equations",
    "chapterName": "Linear Equations",
    "classLevel": 10,
    "summary": "One-Variable Balancing, Pair of Linear Equations in Two Variables, and Graphical & Algebraic Consistency",
    "subtitle": "One-Variable Balancing, Pair of Linear Equations in Two Variables, and Graphical & Algebraic Consistency",
    "pdfUrl": "/revision/cheat-sheets/10/maths/linear-equations.pdf"
  },
  {
    "id": "builtin-10-maths-arithmetic-progressions",
    "title": "Arithmetic Progressions Revision Sheet",
    "subject": "Maths",
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "chapter": "Arithmetic Progressions",
    "chapterSlug": "arithmetic-progressions",
    "chapterName": "Arithmetic Progressions",
    "classLevel": 10,
    "summary": "Constant Common Difference, General n-th Term Formula, and Sum of First n Terms",
    "subtitle": "Constant Common Difference, General n-th Term Formula, and Sum of First n Terms",
    "pdfUrl": "/revision/cheat-sheets/10/maths/arithmetic-progressions.pdf"
  },
  {
    "id": "builtin-10-maths-quadratic-equations",
    "title": "Quadratic Equations Revision Sheet",
    "subject": "Maths",
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "chapter": "Quadratic Equations",
    "chapterSlug": "quadratic-equations",
    "chapterName": "Quadratic Equations",
    "classLevel": 10,
    "summary": "Standard Form ax² + bx + c = 0, Factorization, Quadratic Formula, and Discriminant Analysis",
    "subtitle": "Standard Form ax² + bx + c = 0, Factorization, Quadratic Formula, and Discriminant Analysis",
    "pdfUrl": "/revision/cheat-sheets/10/maths/quadratic-equations.pdf"
  },
  {
    "id": "builtin-10-maths-triangles",
    "title": "Triangles Revision Sheet",
    "subject": "Maths",
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "chapter": "Triangles",
    "chapterSlug": "triangles",
    "chapterName": "Triangles",
    "classLevel": 10,
    "summary": "Similarity Criteria (AAA, SAS, SSS), Basic Proportionality Theorem (Thales' Theorem), and Proportional Lengths",
    "subtitle": "Similarity Criteria (AAA, SAS, SSS), Basic Proportionality Theorem (Thales' Theorem), and Proportional Lengths",
    "pdfUrl": "/revision/cheat-sheets/10/maths/triangles.pdf"
  },
  {
    "id": "builtin-10-maths-trigonometry",
    "title": "Introduction to Trigonometry Revision Sheet",
    "subject": "Maths",
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "chapter": "Introduction to Trigonometry",
    "chapterSlug": "trigonometry",
    "chapterName": "Introduction to Trigonometry",
    "classLevel": 10,
    "summary": "Right-Triangle Ratios, Standard Angles (0° to 90°), Pythagorean Identities, and Heights & Distances",
    "subtitle": "Right-Triangle Ratios, Standard Angles (0° to 90°), Pythagorean Identities, and Heights & Distances",
    "pdfUrl": "/revision/cheat-sheets/10/maths/trigonometry.pdf"
  },
  {
    "id": "builtin-10-maths-statistics-10",
    "title": "Statistics and Probability Revision Sheet",
    "subject": "Maths",
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "chapter": "Statistics and Probability",
    "chapterSlug": "statistics-10",
    "chapterName": "Statistics and Probability",
    "classLevel": 10,
    "summary": "Grouped Central Tendency (Mean, Median, Mode), Empirical Formula, and Classical Probability",
    "subtitle": "Grouped Central Tendency (Mean, Median, Mode), Empirical Formula, and Classical Probability",
    "pdfUrl": "/revision/cheat-sheets/10/maths/statistics-10.pdf"
  },
  {
    "id": "builtin-10-science-chemical-reactions",
    "title": "Chemical Reactions and Equations Revision Sheet",
    "subject": "Science",
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "chapter": "Chemical Reactions and Equations",
    "chapterSlug": "chemical-reactions",
    "chapterName": "Chemical Reactions and Equations",
    "classLevel": 10,
    "summary": "Law of Conservation of Mass, Reaction Classifications, Redox Processes, Corrosion, and Rancidity",
    "subtitle": "Law of Conservation of Mass, Reaction Classifications, Redox Processes, Corrosion, and Rancidity",
    "pdfUrl": "/revision/cheat-sheets/10/science/chemical-reactions.pdf"
  },
  {
    "id": "builtin-10-science-acids-bases-salts",
    "title": "Acids, Bases and Salts Revision Sheet",
    "subject": "Science",
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "chapter": "Acids, Bases and Salts",
    "chapterSlug": "acids-bases-salts",
    "chapterName": "Acids, Bases and Salts",
    "classLevel": 10,
    "summary": "Indicators, pH Scale, Chlor-Alkali Process, and Preparation & Uses of Industrial Salts",
    "subtitle": "Indicators, pH Scale, Chlor-Alkali Process, and Preparation & Uses of Industrial Salts",
    "pdfUrl": "/revision/cheat-sheets/10/science/acids-bases-salts.pdf"
  },
  {
    "id": "builtin-10-science-life-processes",
    "title": "Life Processes Revision Sheet",
    "subject": "Science",
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "chapter": "Life Processes",
    "chapterSlug": "life-processes",
    "chapterName": "Life Processes",
    "classLevel": 10,
    "summary": "Autotrophic & Heterotrophic Nutrition, Cellular Respiration, Double Circulation, and Nephron Excretion",
    "subtitle": "Autotrophic & Heterotrophic Nutrition, Cellular Respiration, Double Circulation, and Nephron Excretion",
    "pdfUrl": "/revision/cheat-sheets/10/science/life-processes.pdf"
  },
  {
    "id": "builtin-10-science-light",
    "title": "Light, Reflection and Refraction Revision Sheet",
    "subject": "Science",
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "chapter": "Light, Reflection and Refraction",
    "chapterSlug": "light",
    "chapterName": "Light, Reflection and Refraction",
    "classLevel": 10,
    "summary": "Spherical Mirrors, Snell's Law of Refraction, Refractive Index, Thin Lenses, and Lens Power",
    "subtitle": "Spherical Mirrors, Snell's Law of Refraction, Refractive Index, Thin Lenses, and Lens Power",
    "pdfUrl": "/revision/cheat-sheets/10/science/light.pdf"
  },
  {
    "id": "builtin-10-science-electricity",
    "title": "Electricity Revision Sheet",
    "subject": "Science",
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "chapter": "Electricity",
    "chapterSlug": "electricity",
    "chapterName": "Electricity",
    "classLevel": 10,
    "summary": "Electric Current, Potential Difference, Ohm's Law, Resistivity, Series/Parallel Networks, and Joule's Heating",
    "subtitle": "Electric Current, Potential Difference, Ohm's Law, Resistivity, Series/Parallel Networks, and Joule's Heating",
    "pdfUrl": "/revision/cheat-sheets/10/science/electricity.pdf"
  },
  {
    "id": "builtin-10-social-science-nationalism-india",
    "title": "Nationalism in India Revision Sheet",
    "subject": "Social Science",
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "chapter": "Nationalism in India",
    "chapterSlug": "nationalism-india",
    "chapterName": "Nationalism in India",
    "classLevel": 10,
    "summary": "Satyagraha, Non-Cooperation Movement (1920), Civil Disobedience Movement (1930), and Collective Belonging",
    "subtitle": "Satyagraha, Non-Cooperation Movement (1920), Civil Disobedience Movement (1930), and Collective Belonging",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/nationalism-india.pdf"
  },
  {
    "id": "builtin-10-social-science-resources-development",
    "title": "Resources and Development Revision Sheet",
    "subject": "Social Science",
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "chapter": "Resources and Development",
    "chapterSlug": "resources-development",
    "chapterName": "Resources and Development",
    "classLevel": 10,
    "summary": "Sustainable Development, Resource Planning in India, Land Degradation, and Classification of Indian Soils",
    "subtitle": "Sustainable Development, Resource Planning in India, Land Degradation, and Classification of Indian Soils",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/resources-development.pdf"
  },
  {
    "id": "builtin-10-social-science-power-sharing",
    "title": "Power Sharing Revision Sheet",
    "subject": "Social Science",
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "chapter": "Power Sharing",
    "chapterSlug": "power-sharing",
    "chapterName": "Power Sharing",
    "classLevel": 10,
    "summary": "Belgium's Accommodation vs. Sri Lanka's Majoritarianism, Prudential & Moral Reasons, and Four Forms of Power Sharing",
    "subtitle": "Belgium's Accommodation vs. Sri Lanka's Majoritarianism, Prudential & Moral Reasons, and Four Forms of Power Sharing",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/power-sharing.pdf"
  },
  {
    "id": "builtin-10-social-science-development-economics",
    "title": "Development Revision Sheet",
    "subject": "Social Science",
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "chapter": "Development",
    "chapterSlug": "development-economics",
    "chapterName": "Development",
    "classLevel": 10,
    "summary": "Per Capita Income, World Bank vs. UNDP Human Development Index (HDI), Public Facilities, and Sustainability",
    "subtitle": "Per Capita Income, World Bank vs. UNDP Human Development Index (HDI), Public Facilities, and Sustainability",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/development-economics.pdf"
  },
  {
    "id": "builtin-10-english-reading-grammar-10",
    "title": "Reading and Grammar Revision Sheet",
    "subject": "English",
    "subjectId": "english-10",
    "subjectName": "English",
    "subjectSlug": "english",
    "chapter": "Reading and Grammar",
    "chapterSlug": "reading-grammar-10",
    "chapterName": "Reading and Grammar",
    "classLevel": 10,
    "summary": "Subject-Verb Concord, Reported Speech (Direct to Indirect), Tenses, Modals, Determiners, and Error Editing",
    "subtitle": "Subject-Verb Concord, Reported Speech (Direct to Indirect), Tenses, Modals, Determiners, and Error Editing",
    "pdfUrl": "/revision/cheat-sheets/10/english/reading-grammar-10.pdf"
  },
  {
    "id": "builtin-10-english-first-flight-10",
    "title": "First Flight Prose and Poetry Revision Sheet",
    "subject": "English",
    "subjectId": "english-10",
    "subjectName": "English",
    "subjectSlug": "english",
    "chapter": "First Flight Prose and Poetry",
    "chapterSlug": "first-flight-10",
    "chapterName": "First Flight Prose and Poetry",
    "classLevel": 10,
    "summary": "A Letter to God, Nelson Mandela, Dust of Snow, Fire and Ice, Poetic Devices, and Character Themes",
    "subtitle": "A Letter to God, Nelson Mandela, Dust of Snow, Fire and Ice, Poetic Devices, and Character Themes",
    "pdfUrl": "/revision/cheat-sheets/10/english/first-flight-10.pdf"
  },
  {
    "id": "builtin-12-mathematics-relations-functions",
    "title": "Relations and Functions Revision Sheet",
    "subject": "Mathematics",
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "chapter": "Relations and Functions",
    "chapterSlug": "relations-functions",
    "chapterName": "Relations and Functions",
    "classLevel": 12,
    "summary": "Reflexive, Symmetric, and Transitive Relations, Equivalence Classes, and Bijective Functions",
    "subtitle": "Reflexive, Symmetric, and Transitive Relations, Equivalence Classes, and Bijective Functions",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/relations-functions.pdf"
  },
  {
    "id": "builtin-12-mathematics-matrices-determinants",
    "title": "Matrices and Determinants Revision Sheet",
    "subject": "Mathematics",
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "chapter": "Matrices and Determinants",
    "chapterSlug": "matrices-determinants",
    "chapterName": "Matrices and Determinants",
    "classLevel": 12,
    "summary": "Symmetric & Skew-Symmetric Decomposition, Determinant Scaling Laws, Adjoint Properties, and Matrix System Solver",
    "subtitle": "Symmetric & Skew-Symmetric Decomposition, Determinant Scaling Laws, Adjoint Properties, and Matrix System Solver",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/matrices-determinants.pdf"
  },
  {
    "id": "builtin-12-mathematics-calculus-continuity",
    "title": "Continuity and Differentiability Revision Sheet",
    "subject": "Mathematics",
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "chapter": "Continuity and Differentiability",
    "chapterSlug": "calculus-continuity",
    "chapterName": "Continuity and Differentiability",
    "classLevel": 12,
    "summary": "Left/Right Limits, Differentiability vs. Continuity, Chain Rule, Implicit, Logarithmic, and Parametric Derivatives",
    "subtitle": "Left/Right Limits, Differentiability vs. Continuity, Chain Rule, Implicit, Logarithmic, and Parametric Derivatives",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/calculus-continuity.pdf"
  },
  {
    "id": "builtin-12-mathematics-integrals",
    "title": "Integrals Revision Sheet",
    "subject": "Mathematics",
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "chapter": "Integrals",
    "chapterSlug": "integrals",
    "chapterName": "Integrals",
    "classLevel": 12,
    "summary": "Indefinite Antiderivatives, Substitution, Partial Fractions, Integration by Parts (ILATE), and Definite Integral King's Rule",
    "subtitle": "Indefinite Antiderivatives, Substitution, Partial Fractions, Integration by Parts (ILATE), and Definite Integral King's Rule",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/integrals.pdf"
  },
  {
    "id": "builtin-12-physics-electrostatics",
    "title": "Electric Charges and Fields Revision Sheet",
    "subject": "Physics",
    "subjectId": "physics-12",
    "subjectName": "Physics",
    "subjectSlug": "physics",
    "chapter": "Electric Charges and Fields",
    "chapterSlug": "electrostatics",
    "chapterName": "Electric Charges and Fields",
    "classLevel": 12,
    "summary": "Coulomb's Law, Electric Field Lines, Electric Dipole Torque & Field, Electric Flux, and Gauss's Law Applications",
    "subtitle": "Coulomb's Law, Electric Field Lines, Electric Dipole Torque & Field, Electric Flux, and Gauss's Law Applications",
    "pdfUrl": "/revision/cheat-sheets/12/physics/electrostatics.pdf"
  },
  {
    "id": "builtin-12-physics-current-electricity",
    "title": "Current Electricity Revision Sheet",
    "subject": "Physics",
    "subjectId": "physics-12",
    "subjectName": "Physics",
    "subjectSlug": "physics",
    "chapter": "Current Electricity",
    "chapterSlug": "current-electricity",
    "chapterName": "Current Electricity",
    "classLevel": 12,
    "summary": "Drift Velocity, Mobility, Microscopic Ohm's Law, Temperature Dependence of Resistivity, Cells, and Kirchhoff's Rules",
    "subtitle": "Drift Velocity, Mobility, Microscopic Ohm's Law, Temperature Dependence of Resistivity, Cells, and Kirchhoff's Rules",
    "pdfUrl": "/revision/cheat-sheets/12/physics/current-electricity.pdf"
  },
  {
    "id": "builtin-12-physics-ray-optics",
    "title": "Ray Optics and Optical Instruments Revision Sheet",
    "subject": "Physics",
    "subjectId": "physics-12",
    "subjectName": "Physics",
    "subjectSlug": "physics",
    "chapter": "Ray Optics and Optical Instruments",
    "chapterSlug": "ray-optics",
    "chapterName": "Ray Optics and Optical Instruments",
    "classLevel": 12,
    "summary": "Total Internal Reflection (TIR), Spherical Refraction, Lens Maker's Formula, Prism Deviation, and Microscopes/Telescopes",
    "subtitle": "Total Internal Reflection (TIR), Spherical Refraction, Lens Maker's Formula, Prism Deviation, and Microscopes/Telescopes",
    "pdfUrl": "/revision/cheat-sheets/12/physics/ray-optics.pdf"
  },
  {
    "id": "builtin-12-chemistry-solutions-12",
    "title": "Solutions Revision Sheet",
    "subject": "Chemistry",
    "subjectId": "chemistry-12",
    "subjectName": "Chemistry",
    "subjectSlug": "chemistry",
    "chapter": "Solutions",
    "chapterSlug": "solutions-12",
    "chapterName": "Solutions",
    "classLevel": 12,
    "summary": "Concentration Terms, Henry's & Raoult's Laws, Ideal vs. Non-Ideal Solutions, Colligative Properties, and Van't Hoff Factor",
    "subtitle": "Concentration Terms, Henry's & Raoult's Laws, Ideal vs. Non-Ideal Solutions, Colligative Properties, and Van't Hoff Factor",
    "pdfUrl": "/revision/cheat-sheets/12/chemistry/solutions-12.pdf"
  },
  {
    "id": "builtin-12-chemistry-electrochemistry",
    "title": "Electrochemistry Revision Sheet",
    "subject": "Chemistry",
    "subjectId": "chemistry-12",
    "subjectName": "Chemistry",
    "subjectSlug": "chemistry",
    "chapter": "Electrochemistry",
    "chapterSlug": "electrochemistry",
    "chapterName": "Electrochemistry",
    "classLevel": 12,
    "summary": "Galvanic Cells, Nernst Equation, Gibbs Energy, Molar Conductivity, Kohlrausch's Law, and Faraday's Laws of Electrolysis",
    "subtitle": "Galvanic Cells, Nernst Equation, Gibbs Energy, Molar Conductivity, Kohlrausch's Law, and Faraday's Laws of Electrolysis",
    "pdfUrl": "/revision/cheat-sheets/12/chemistry/electrochemistry.pdf"
  },
  {
    "id": "builtin-12-chemistry-chemical-kinetics",
    "title": "Chemical Kinetics Revision Sheet",
    "subject": "Chemistry",
    "subjectId": "chemistry-12",
    "subjectName": "Chemistry",
    "subjectSlug": "chemistry",
    "chapter": "Chemical Kinetics",
    "chapterSlug": "chemical-kinetics",
    "chapterName": "Chemical Kinetics",
    "classLevel": 12,
    "summary": "Rate Law, Order vs. Molecularity, Zero-Order & First-Order Integrated Rate Laws, Half-Life, and Arrhenius Equation",
    "subtitle": "Rate Law, Order vs. Molecularity, Zero-Order & First-Order Integrated Rate Laws, Half-Life, and Arrhenius Equation",
    "pdfUrl": "/revision/cheat-sheets/12/chemistry/chemical-kinetics.pdf"
  }
];

/** Lightweight metadata alias so list/shelf views never pull full sheet bodies into the client bundle. */
export const REVISION_SHEETS: RevisionSheetMetadata[] = REVISION_SHEET_METADATA;

export function getRevisionSheetMetadata(filters?: {
  classLevel?: 10 | 12;
  subjectId?: string;
  subjectSlug?: string;
  chapterSlug?: string;
}): RevisionSheetMetadata[] {
  if (!filters) return REVISION_SHEET_METADATA;
  return REVISION_SHEET_METADATA.filter((item) => {
    if (filters.classLevel && item.classLevel !== filters.classLevel) return false;
    if (filters.subjectId && item.subjectId !== filters.subjectId) return false;
    if (
      filters.subjectSlug &&
      item.subjectSlug.toLowerCase() !== filters.subjectSlug.toLowerCase()
    ) {
      return false;
    }
    if (filters.chapterSlug && item.chapterSlug !== filters.chapterSlug) return false;
    return true;
  });
}

export function getRevisionSheetMetaBySlug(
  chapterSlug: string,
  classLevel?: 10 | 12
): RevisionSheetMetadata | undefined {
  return REVISION_SHEET_METADATA.find(
    (s) =>
      s.chapterSlug === chapterSlug &&
      (classLevel === undefined || s.classLevel === classLevel)
  );
}

/** Loads the full revision sheet body on demand via dynamic import. */
export async function loadRevisionSheetContent(
  chapterSlug: string,
  classLevel?: 10 | 12
): Promise<ChapterRevisionSheet | undefined> {
  const { REVISION_SHEETS_FULL } = await import("./revisionSheetsFull");
  return REVISION_SHEETS_FULL.find(
    (s) =>
      s.chapterSlug === chapterSlug &&
      (classLevel === undefined || s.classLevel === classLevel)
  );
}

export const getRevisionSheet = loadRevisionSheetContent;
