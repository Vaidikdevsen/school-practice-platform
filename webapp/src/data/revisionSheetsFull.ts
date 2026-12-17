import type { ChapterRevisionSheet } from "./revisionSheets";

/*
 * Full interactive revision sheet payloads (formulas, comparison tables, key concepts, and PYQs).
 * Loaded on-demand via dynamic import so list/shelf views never bundle the full content.
 */
export const REVISION_SHEETS_FULL: ChapterRevisionSheet[] = [
  {
    "chapterSlug": "linear-equations",
    "chapterName": "Linear Equations",
    "classLevel": 10,
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "subtitle": "One-Variable Balancing, Pair of Linear Equations in Two Variables, and Graphical & Algebraic Consistency",
    "overview": "Linear equations represent first-degree algebraic balances where every operation performed on one side must be mirrored on the other. In two variables, a simultaneous pair a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0 models two straight lines in the Cartesian plane whose intersection points correspond directly to algebraic solutions.",
    "formulas": [
      {
        "label": "Single-Variable Linear Balance",
        "expr": "ax + b = c  ⇒  x = (c − b) / a   (a ≠ 0)",
        "note": "Same operation on both sides preserves equality."
      },
      {
        "label": "General Pair in Two Variables",
        "expr": "a₁x + b₁y + c₁ = 0  and  a₂x + b₂y + c₂ = 0",
        "note": "Represents two straight lines in the xy-plane."
      },
      {
        "label": "Unique Solution (Intersecting)",
        "expr": "a₁ / a₂ ≠ b₁ / b₂",
        "note": "Consistent and independent system (1 intersection point)."
      },
      {
        "label": "Infinitely Many Solutions (Coincident)",
        "expr": "a₁ / a₂ = b₁ / b₂ = c₁ / c₂",
        "note": "Consistent and dependent system (overlapping lines)."
      },
      {
        "label": "No Solution (Parallel Lines)",
        "expr": "a₁ / a₂ = b₁ / b₂ ≠ c₁ / c₂",
        "note": "Inconsistent system (parallel non-intersecting lines)."
      },
      {
        "label": "Upstream & Downstream Speed",
        "expr": "u_up = u − v,   u_down = u + v   (u = boat in still water, v = stream)",
        "note": "Time = Distance / Speed."
      }
    ],
    "tableTitle": "Coefficient Ratio Conditions and Graphical Interpretations Raise Direct 1-Mark and 2-Mark Board Questions",
    "tableHeaders": [
      "Ratio Condition",
      "Graphical Representation",
      "Algebraic Nature of Solutions",
      "System Classification"
    ],
    "tableRows": [
      [
        "a₁/a₂ ≠ b₁/b₂",
        "Intersecting lines at a single point",
        "Exactly one unique solution (x, y)",
        "Consistent (Independent)"
      ],
      [
        "a₁/a₂ = b₁/b₂ = c₁/c₂",
        "Coincident (overlapping) lines",
        "Infinitely many solutions",
        "Consistent (Dependent)"
      ],
      [
        "a₁/a₂ = b₁/b₂ ≠ c₁/c₂",
        "Parallel non-intersecting lines",
        "No real solution exists",
        "Inconsistent"
      ],
      [
        "ax + b = 0 (a ≠ 0)",
        "Vertical line parallel to y-axis",
        "Unique solution x = −b/a",
        "Single-variable linear balance"
      ]
    ],
    "keyPoints": [
      {
        "title": "Principle of Balancing (Single Variable)",
        "detail": "An equation behaves like a balanced scale: adding, subtracting, multiplying, or dividing both sides by the same non-zero constant preserves equality. For example, in 2x + 6 = 14, subtracting 6 from both sides yields 2x = 8, and dividing by 2 isolates x = 4."
      },
      {
        "title": "Substitution Method",
        "detail": "Isolate one variable from the simpler equation (e.g., y = (c₁ − a₁x)/b₁) and substitute that expression into the second equation to reduce the system to a single variable. Ideal when one variable has a coefficient of 1 or −1."
      },
      {
        "title": "Elimination by Equating Coefficients",
        "detail": "Multiply both equations by suitable constants so the coefficients of one variable become equal in magnitude, then add (if signs are opposite) or subtract (if signs are identical) to eliminate that variable immediately."
      },
      {
        "title": "Word-Problem Translation Strategy",
        "detail": "Assign explicit variables x and y to the two unknown quantities (such as digit positions 10x + y, upstream speed u − v, or fixed charge plus per-kilometre tariff) and verify that both conditions in the problem statement form independent equations."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Solve 2x + 6 = 14 and 3x − 5 = 16.",
        "solution": "For 2x + 6 = 14, subtract 6 from both sides to obtain 2x = 8, giving x = 4. For 3x − 5 = 16, add 5 to both sides to get 3x = 21, giving x = 7."
      },
      {
        "tag": "Consistency Parameter k",
        "marks": 3,
        "question": "Find the value of k for which the pair 3x + y = 1 and (2k − 1)x + (k − 1)y = 2k + 1 has no solution.",
        "solution": "Apply the parallel-line condition a₁/a₂ = b₁/b₂ ≠ c₁/c₂. Equating 3/(2k − 1) = 1/(k − 1) gives 3k − 3 = 2k − 1, so k = 2. Checking c₁/c₂ = 1/5 ≠ 1/1 confirms k = 2 yields no solution."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "For what value of k will the pair of linear equations kx + 3y − (k − 3) = 0 and 12x + ky − k = 0 have infinitely many solutions?",
        "solution": "For infinitely many solutions, a₁/a₂ = b₁/b₂ = c₁/c₂ ⇒ k/12 = 3/k = (k − 3)/k. From k/12 = 3/k, we get k² = 36 ⇒ k = ±6. From 3/k = (k − 3)/k (for k ≠ 0), 3 = k − 3 ⇒ k = 6. Since k = 6 satisfies both ratios (6/12 = 3/6 = 3/6 = 1/2), the required value is k = 6."
      }
    ],
    "examWatchOut": "Always rewrite both equations in standard form (ax + by + c = 0 or ax + by = c on the same side) before comparing c₁/c₂; mixing constant terms across opposite sides of the equals sign flips the sign of c₁/c₂.",
    "pdfUrl": "/revision/cheat-sheets/10/maths/linear-equations.pdf"
  },
  {
    "chapterSlug": "arithmetic-progressions",
    "chapterName": "Arithmetic Progressions",
    "classLevel": 10,
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "subtitle": "Constant Common Difference, General n-th Term Formula, and Sum of First n Terms",
    "overview": "An Arithmetic Progression (AP) is an ordered sequence of numbers in which each term after the first is obtained by adding a fixed constant d, called the common difference, to the preceding term. Because the gap between consecutive terms remains invariant under uniform shifts, two parameters—the first term a and common difference d—completely determine the entire progression.",
    "formulas": [
      {
        "label": "Common Difference",
        "expr": "d = aₖ₊₁ − aₖ = a₂ − a₁",
        "note": "Constant gap between any term and its preceding term."
      },
      {
        "label": "General n-th Term from Start",
        "expr": "aₙ = a + (n − 1)d",
        "note": "a = first term, d = common difference, n = position."
      },
      {
        "label": "n-th Term from the End",
        "expr": "aₙ(end) = l − (n − 1)d",
        "note": "l = last term of the finite AP."
      },
      {
        "label": "Sum of First n Terms (Standard)",
        "expr": "Sₙ = (n / 2) [ 2a + (n − 1)d ]",
        "note": "Use when first term a, common difference d, and n are known."
      },
      {
        "label": "Sum of First n Terms (First & Last)",
        "expr": "Sₙ = (n / 2) (a + l)",
        "note": "Use when first term a and last term l = aₙ are known."
      },
      {
        "label": "Recovering Term from Sum Sₙ",
        "expr": "aₙ = Sₙ − Sₙ₋₁  (for n ≥ 2),   a₁ = S₁",
        "note": "Arithmetic Mean of a and b is A = (a + b) / 2."
      }
    ],
    "tableTitle": "Core Formulas Governing General Terms, Partial Sums, and Arithmetic Means",
    "tableHeaders": [
      "Formula Name",
      "Algebraic Expression",
      "Variable Definitions",
      "Primary Board Application"
    ],
    "tableRows": [
      [
        "Common Difference",
        "d = aₖ₊₁ − aₖ = a₂ − a₁",
        "Consecutive terms aₖ and aₖ₊₁",
        "Verifying if a sequence is an AP"
      ],
      [
        "n-th Term from Start",
        "aₙ = a + (n − 1)d",
        "a = first term, n = term position",
        "Finding a specific term or index n"
      ],
      [
        "n-th Term from End",
        "aₙ(end) = l − (n − 1)d",
        "l = last term of finite AP",
        "Direct backward lookup without counting"
      ],
      [
        "Sum of First n Terms",
        "Sₙ = (n/2)[2a + (n − 1)d] = (n/2)(a + l)",
        "Sₙ = cumulative sum of n terms",
        "Total sum when d or last term l is known"
      ],
      [
        "Term from Cumulative Sum",
        "aₙ = Sₙ − Sₙ₋₁ (for n ≥ 2), a₁ = S₁",
        "Sₙ given as a quadratic in n",
        "Extracting sequence from sum formula"
      ]
    ],
    "keyPoints": [
      {
        "title": "Shift Invariance of Common Difference",
        "detail": "If the same constant c is added to or subtracted from every term of an AP, the new sequence remains an AP with the exact same common difference d because (a₂ + c) − (a₁ + c) = a₂ − a₁ = d. The constant c cancels out upon subtraction."
      },
      {
        "title": "Feasibility of Term Position n",
        "detail": "The position index n must always be a positive integer (n ∈ {1, 2, 3, ...}). When testing whether a value X belongs to an AP, solve X = a + (n − 1)d for n; if n is fractional, zero, or negative, X is not a term of the progression."
      },
      {
        "title": "Symmetric Term Selection in Word Problems",
        "detail": "When the sum of consecutive terms is given, choose symmetric representations so d cancels during addition: use (a − d, a, a + d) for 3 terms in AP, and (a − 3d, a − d, a + d, a + 3d) with common difference 2d for 4 terms."
      },
      {
        "title": "First Negative Term Determination",
        "detail": "To find the first negative term of a decreasing AP (where d < 0), solve the strict inequality a + (n − 1)d < 0 and take the smallest integer n satisfying the bound."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2022",
        "marks": 2,
        "question": "Find the 10th term of the AP 3, 7, 11, ...",
        "solution": "Here first term a = 3, common difference d = 7 − 3 = 4, and n = 10. Using aₙ = a + (n − 1)d gives a₁₀ = 3 + (10 − 1) × 4 = 3 + 36 = 39."
      },
      {
        "tag": "Board PYQ 2023",
        "marks": 3,
        "question": "Find the sum of the first 10 terms of the AP 2, 5, 8, 11, ...",
        "solution": "Here a = 2, d = 5 − 2 = 3, and n = 10. Substituting into Sₙ = (n/2)[2a + (n − 1)d] gives S₁₀ = (10/2)[2(2) + 9(3)] = 5 × (4 + 27) = 5 × 31 = 155."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "The sum of the first n terms of an AP is given by Sₙ = 3n² + 5n. Find the n-th term of the AP and hence find its 20th term.",
        "solution": "Using aₙ = Sₙ − Sₙ₋₁: S₁ = 3(1)² + 5(1) = 8 = a₁, and S₂ = 3(2)² + 5(2) = 22 ⇒ a₂ = S₂ − S₁ = 22 − 8 = 14. Common difference d = a₂ − a₁ = 14 − 8 = 6. Therefore, the n-th term is aₙ = a + (n − 1)d = 8 + (n − 1)6 = 6n + 2, and the 20th term is a₂₀ = 6(20) + 2 = 122."
      }
    ],
    "examWatchOut": "Do not confuse aₙ (the value of the n-th term) with Sₙ (the sum of the first n terms). Read carefully whether a question asks for 'the 15th instalment' (a₁₅) or 'the total paid in 15 instalments' (S₁₅).",
    "pdfUrl": "/revision/cheat-sheets/10/maths/arithmetic-progressions.pdf"
  },
  {
    "chapterSlug": "quadratic-equations",
    "chapterName": "Quadratic Equations",
    "classLevel": 10,
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "subtitle": "Standard Form ax² + bx + c = 0, Factorization, Quadratic Formula, and Discriminant Analysis",
    "overview": "A quadratic equation in x takes the standard form ax² + bx + c = 0 where a, b, c are real numbers and a ≠ 0. Every quadratic equation has at most two real roots, which represent the x-coordinates where the parabola y = ax² + bx + c intersects or touches the horizontal x-axis.",
    "formulas": [
      {
        "label": "Standard Quadratic Form",
        "expr": "ax² + bx + c = 0   (a ≠ 0, a, b, c ∈ R)",
        "note": "Degree-2 polynomial equation with at most 2 real roots."
      },
      {
        "label": "Discriminant",
        "expr": "D = b² − 4ac",
        "note": "Determines the nature of roots and x-axis intersection."
      },
      {
        "label": "Quadratic Formula (Sridharacharya)",
        "expr": "x = [ −b ± √(b² − 4ac) ] / (2a)",
        "note": "Yields both roots directly when D ≥ 0."
      },
      {
        "label": "Sum and Product of Roots (α, β)",
        "expr": "α + β = −b / a,    α · β = c / a",
        "note": "Quadratic from roots: x² − (α + β)x + αβ = 0."
      },
      {
        "label": "Nature of Roots by D",
        "expr": "D > 0: 2 distinct real;  D = 0: 2 equal real (−b/2a);  D < 0: no real roots",
        "note": "When D = 0, the parabola touches the x-axis at one point."
      }
    ],
    "tableTitle": "Discriminant D = b² − 4ac Governs Both Root Nature and Parabolic Graph Geometry",
    "tableHeaders": [
      "Discriminant Value",
      "Nature of Roots",
      "Root Formula",
      "Parabolic Graph Behaviour (y = ax² + bx + c)"
    ],
    "tableRows": [
      [
        "D = b² − 4ac > 0",
        "Two distinct real roots",
        "x = (−b ± √D) / (2a)",
        "Crosses the x-axis at two distinct points"
      ],
      [
        "D = b² − 4ac = 0",
        "Two equal (repeated) real roots",
        "x = −b / (2a), −b / (2a)",
        "Touches the x-axis tangentially at exactly one point"
      ],
      [
        "D = b² − 4ac < 0",
        "No real roots (complex conjugate)",
        "No real solution in R",
        "Stays entirely above or below the x-axis without touching"
      ],
      [
        "Sum & Product of Roots",
        "α + β = −b/a, αβ = c/a",
        "x² − (α + β)x + αβ = 0",
        "Axis of symmetry lies at x = −b/(2a)"
      ]
    ],
    "keyPoints": [
      {
        "title": "Factorization by Splitting the Middle Term",
        "detail": "To factorize ax² + bx + c = 0, split the linear coefficient b into two numbers p and q such that p + q = b and p × q = a × c. Group terms in pairs and apply the zero-product property: if (rx + s)(tx + u) = 0, then rx + s = 0 or tx + u = 0."
      },
      {
        "title": "Quadratic Formula (Sridharacharya's Rule)",
        "detail": "When factors are irrational or hard to spot, compute the discriminant D = b² − 4ac first. If D ≥ 0, the roots are directly given by x = (−b ± √D)/(2a). Computing D separately prevents arithmetic errors inside the radical."
      },
      {
        "title": "Equal-Root Parameter Problems",
        "detail": "Whenever a board question states that ax² + bx + c = 0 has 'equal roots', 'repeated roots', or 'coincident roots', set b² − 4ac = 0 immediately and solve for the unknown parameter k, then verify that the leading coefficient a ≠ 0."
      },
      {
        "title": "Rejecting Extraneous Physical Roots",
        "detail": "In word problems involving speed, time, age, length, or number of articles, solving the quadratic often produces one positive root and one negative or fractional root. Explicitly state why the unphysical root is rejected."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Find the roots of x² − 5x + 6 = 0.",
        "solution": "We need two numbers whose sum is −5 and product is +6; these are −2 and −3. Factoring gives (x − 2)(x − 3) = 0, so the roots are x = 2 and x = 3."
      },
      {
        "tag": "Board PYQ 2023",
        "marks": 3,
        "question": "Find the discriminant of x² + 4x + 4 = 0 and state the nature of its roots.",
        "solution": "Comparing with ax² + bx + c = 0 gives a = 1, b = 4, c = 4. Thus D = b² − 4ac = 4² − 4(1)(4) = 16 − 16 = 0. Since D = 0, the roots are real and equal (x = −2, −2), and the parabola touches the x-axis at (−2, 0)."
      },
      {
        "tag": "CBSE Board 5-Mark Word Problem",
        "marks": 5,
        "question": "A train travels a distance of 480 km at a uniform speed. If the speed had been 8 km/h less, then it would have taken 3 hours more to cover the same distance. Find the original speed of the train.",
        "solution": "Let the original speed be x km/h. Then 480/(x − 8) − 480/x = 3 ⇒ 480[x − (x − 8)] / [x(x − 8)] = 3 ⇒ (480 × 8) / 3 = x² − 8x ⇒ x² − 8x − 1280 = 0. Factoring gives (x − 40)(x + 32) = 0. Rejecting x = −32 as speed cannot be negative, the original speed of the train is 40 km/h."
      }
    ],
    "examWatchOut": "When b is negative (e.g., x² − 6x + 2 = 0), remember that −b in the numerator of (−b ± √D)/(2a) becomes +6, and b² = (−6)² = +36 is always positive.",
    "pdfUrl": "/revision/cheat-sheets/10/maths/quadratic-equations.pdf"
  },
  {
    "chapterSlug": "triangles",
    "chapterName": "Triangles",
    "classLevel": 10,
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "subtitle": "Similarity Criteria (AAA, SAS, SSS), Basic Proportionality Theorem (Thales' Theorem), and Proportional Lengths",
    "overview": "Unlike congruence, which requires identical size and shape, two geometric figures are similar if they have the same shape—meaning their corresponding angles are equal and their corresponding sides are in the same constant ratio (proportional). Triangle similarity underpins indirect measurement and proportionality across geometry.",
    "formulas": [
      {
        "label": "Basic Proportionality Theorem (Thales)",
        "expr": "If DE ∥ BC in ΔABC  ⇒  AD / DB = AE / EC",
        "note": "Line parallel to one side divides the other two sides proportionally."
      },
      {
        "label": "BPT Full-Side Corollary",
        "expr": "AD / AB = AE / AC = DE / BC   (when DE ∥ BC)",
        "note": "Always use full side AB = AD + DB when finding parallel base DE."
      },
      {
        "label": "Converse of Thales Theorem",
        "expr": "If AD / DB = AE / EC  ⇒  DE ∥ BC",
        "note": "Used to prove a line segment is parallel to the triangle base."
      },
      {
        "label": "AA / SAS / SSS Similarity Ratios",
        "expr": "ΔABC ~ ΔDEF  ⇒  AB / DE = BC / EF = AC / DF = Perimeter(ΔABC) / Perimeter(ΔDEF)",
        "note": "Corresponding angles are equal (∠A=∠D, ∠B=∠E, ∠C=∠F)."
      }
    ],
    "tableTitle": "Similarity Criteria and Proportionality Theorems Required for Geometry Proofs",
    "tableHeaders": [
      "Theorem / Criterion",
      "Hypothesis (Given Condition)",
      "Conclusion (Result)",
      "Key Symbolic Relation"
    ],
    "tableRows": [
      [
        "Basic Proportionality (Thales)",
        "Line DE is drawn parallel to side BC of ΔABC",
        "DE divides AB and AC in the same ratio",
        "AD / DB = AE / EC (and AD/AB = AE/AC)"
      ],
      [
        "Converse of BPT",
        "Line DE divides AB and AC such that AD/DB = AE/EC",
        "Line DE is parallel to third side BC",
        "AD / DB = AE / EC ⇒ DE ∥ BC"
      ],
      [
        "AA (or AAA) Similarity",
        "∠A = ∠D and ∠B = ∠E in ΔABC and ΔDEF",
        "Triangles are similar",
        "ΔABC ~ ΔDEF ⇒ AB/DE = BC/EF = AC/DF"
      ],
      [
        "SSS Similarity",
        "All three corresponding side ratios are equal",
        "Corresponding angles are equal; triangles similar",
        "AB/DE = BC/EF = AC/DF ⇒ ΔABC ~ ΔDEF"
      ],
      [
        "SAS Similarity",
        "One angle equal and including sides proportional",
        "Triangles are similar",
        "∠A = ∠D and AB/DE = AC/DF ⇒ ΔABC ~ ΔDEF"
      ]
    ],
    "keyPoints": [
      {
        "title": "Statement of Basic Proportionality Theorem (Thales' Theorem)",
        "detail": "If a line is drawn parallel to one side of a triangle to intersect the other two sides in distinct points, then the other two sides are divided in the same ratio. In ΔABC with DE ∥ BC, AD/DB = AE/EC."
      },
      {
        "title": "Corollary for Transverse Side DE",
        "detail": "When DE ∥ BC in ΔABC, ∠ADE = ∠ABC and ∠AED = ∠ACB (corresponding angles), so the smaller triangle ΔADE is similar to the full triangle ΔABC by AA similarity. Therefore, AD/AB = AE/AC = DE/BC. Always use the full side AB = AD + DB (not AD/DB) when finding the parallel segment DE."
      },
      {
        "title": "Strict Vertex Correspondence in Similarity",
        "detail": "Writing ΔABC ~ ΔPQR is a positional statement: A corresponds to P, B to Q, and C to R. Once written in correct vertex order, the three side ratios AB/PQ = BC/QR = AC/PR can be read off directly from the letters without re-inspecting the diagram."
      },
      {
        "title": "Internal Angle Bisector & Median Properties",
        "detail": "If two triangles are similar, the ratio of their corresponding perimeters, altitudes, medians, and angle bisectors equals the scale factor of their corresponding sides."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "In ΔABC, DE is parallel to BC with AD = 2 cm, DB = 3 cm, and AE = 4 cm. Find EC.",
        "solution": "Since DE ∥ BC, by the Basic Proportionality Theorem, AD/DB = AE/EC. Substituting the given lengths gives 2/3 = 4/EC ⇒ 2 × EC = 12 ⇒ EC = 6 cm."
      },
      {
        "tag": "Converse Check",
        "marks": 3,
        "question": "In ΔPQR, E and F lie on PQ and PR such that PE = 3.9 cm, EQ = 3 cm, PF = 3.6 cm, and FR = 2.4 cm. Check if EF ∥ QR.",
        "solution": "PE/EQ = 3.9/3 = 1.3, whereas PF/FR = 3.6/2.4 = 1.5. Since PE/EQ ≠ PF/FR, EF is not parallel to QR."
      },
      {
        "tag": "CBSE Board 5-Mark Theorem",
        "marks": 5,
        "question": "State and prove the Basic Proportionality Theorem (Thales' Theorem).",
        "solution": "Statement: If a line is drawn parallel to one side of a triangle to intersect the other two sides in distinct points, the other two sides are divided in the same ratio. Proof outline: In ΔABC with DE ∥ BC, drop perpendiculars EN ⊥ AB and DM ⊥ AC, and join BE and CD. Then Area(ΔADE)/Area(ΔBDE) = (½ AD·EN)/(½ DB·EN) = AD/DB, and Area(ΔADE)/Area(ΔCDE) = (½ AE·DM)/(½ EC·DM) = AE/EC. Since ΔBDE and ΔCDE stand on the same base DE and between the same parallels DE ∥ BC, Area(ΔBDE) = Area(ΔCDE). Hence AD/DB = AE/EC."
      }
    ],
    "examWatchOut": "Never equate AD/DB = DE/BC! Because DE and BC are bases of ΔADE and ΔABC, the correct ratio is AD/AB = DE/BC where AB = AD + DB.",
    "pdfUrl": "/revision/cheat-sheets/10/maths/triangles.pdf"
  },
  {
    "chapterSlug": "trigonometry",
    "chapterName": "Introduction to Trigonometry",
    "classLevel": 10,
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "subtitle": "Right-Triangle Ratios, Standard Angles (0° to 90°), Pythagorean Identities, and Heights & Distances",
    "overview": "Trigonometry links the acute angles of a right-angled triangle to the ratios of its sides. Relative to a chosen acute angle θ, the side directly across from θ is the Opposite (Perpendicular P), the side next to θ is the Adjacent (Base B), and the side opposite the right angle is the Hypotenuse (H).",
    "formulas": [
      {
        "label": "Primary Right-Triangle Ratios",
        "expr": "sin θ = P / H,   cos θ = B / H,   tan θ = P / B = sin θ / cos θ",
        "note": "P = Opposite, B = Adjacent, H = Hypotenuse (H² = P² + B²)."
      },
      {
        "label": "Reciprocal Ratios",
        "expr": "cosec θ = 1 / sin θ,   sec θ = 1 / cos θ,   cot θ = 1 / tan θ = cos θ / sin θ",
        "note": "sin θ · cosec θ = 1; cos θ · sec θ = 1; tan θ · cot θ = 1."
      },
      {
        "label": "Pythagorean Identity 1",
        "expr": "sin²θ + cos²θ = 1  ⇒  sin²θ = 1 − cos²θ,  cos²θ = 1 − sin²θ",
        "note": "Valid for all angles θ."
      },
      {
        "label": "Pythagorean Identity 2",
        "expr": "1 + tan²θ = sec²θ  ⇒  sec²θ − tan²θ = 1 = (sec θ − tan θ)(sec θ + tan θ)",
        "note": "sec θ + tan θ and sec θ − tan θ are reciprocals."
      },
      {
        "label": "Pythagorean Identity 3",
        "expr": "1 + cot²θ = cosec²θ  ⇒  cosec²θ − cot²θ = 1",
        "note": "cosec θ + cot θ and cosec θ − cot θ are reciprocals."
      },
      {
        "label": "Standard Values (30°, 45°, 60°)",
        "expr": "sin(30°,45°,60°) = (1/2, 1/√2, √3/2);   tan(30°,45°,60°) = (1/√3, 1, √3)",
        "note": "cos(30°,45°,60°) = (√3/2, 1/√2, 1/2)."
      }
    ],
    "tableTitle": "Exact Trigonometric Ratios for Standard Acute Angles (0°, 30°, 45°, 60°, 90°)",
    "tableHeaders": [
      "Ratio / Definition",
      "0°",
      "30°",
      "45°",
      "60°",
      "90°"
    ],
    "tableRows": [
      [
        "sin θ = Opposite / Hypotenuse (P/H)",
        "0",
        "1/2",
        "1/√2",
        "√3/2",
        "1"
      ],
      [
        "cos θ = Adjacent / Hypotenuse (B/H)",
        "1",
        "√3/2",
        "1/√2",
        "1/2",
        "0"
      ],
      [
        "tan θ = sin θ / cos θ (P/B)",
        "0",
        "1/√3",
        "1",
        "√3",
        "Not defined"
      ],
      [
        "cosec θ = 1 / sin θ (H/P)",
        "Not defined",
        "2",
        "√2",
        "2/√3",
        "1"
      ],
      [
        "sec θ = 1 / cos θ (H/B)",
        "1",
        "2/√3",
        "√2",
        "2",
        "Not defined"
      ],
      [
        "cot θ = cos θ / sin θ (B/P)",
        "Not defined",
        "√3",
        "1",
        "1/√3",
        "0"
      ]
    ],
    "keyPoints": [
      {
        "title": "Fundamental Pythagorean Identities",
        "detail": "Applying Pythagoras' theorem P² + B² = H² yields three universal identities valid for all acute angles: (1) sin²θ + cos²θ = 1; (2) 1 + tan²θ = sec²θ (so sec²θ − tan²θ = 1); and (3) 1 + cot²θ = cosec²θ (so cosec²θ − cot²θ = 1)."
      },
      {
        "title": "Difference-of-Squares Factorization in Proofs",
        "detail": "Because sec²θ − tan²θ = 1 factors as (sec θ − tan θ)(sec θ + tan θ) = 1, the expressions (sec θ + tan θ) and (sec θ − tan θ) are reciprocals of each other. If sec θ + tan θ = p, then sec θ − tan θ = 1/p immediately."
      },
      {
        "title": "Heights and Distances: Elevation vs. Depression",
        "detail": "The line of sight connects the observer's eye to the object. The angle of elevation is measured upward from the horizontal level to an object above the eye; the angle of depression is measured downward from the horizontal level to an object below. By alternate interior angles between parallel horizontals, Angle of Depression = Angle of Elevation."
      },
      {
        "title": "Converting Everything to sin θ and cos θ",
        "detail": "When proving complex trigonometric identities, rewrite tan θ, cot θ, sec θ, and cosec θ in terms of sin θ and cos θ, combine fractions over a common denominator, and simplify using sin²θ + cos²θ = 1."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2022",
        "marks": 2,
        "question": "If tan A = 3/4 for an acute angle A, find sin A and cos A.",
        "solution": "Let Opposite = 3k and Adjacent = 4k. By Pythagoras' theorem, Hypotenuse H = √((3k)² + (4k)²) = √(25k²) = 5k. Therefore, sin A = Opposite/H = 3/5 and cos A = Adjacent/H = 4/5."
      },
      {
        "tag": "Board PYQ 2023",
        "marks": 3,
        "question": "Evaluate sin²30° + cos²30° and verify with the identity.",
        "solution": "Using standard values, sin 30° = 1/2 and cos 30° = √3/2. Thus (1/2)² + (√3/2)² = 1/4 + 3/4 = 1, confirming sin²θ + cos²θ = 1."
      },
      {
        "tag": "CBSE Board 3-Mark Identity Proof",
        "marks": 3,
        "question": "Prove that: (sin A + cosec A)² + (cos A + sec A)² = 7 + tan²A + cot²A.",
        "solution": "Expanding LHS: (sin²A + cosec²A + 2 sin A cosec A) + (cos²A + sec²A + 2 cos A sec A). Since sin A cosec A = 1 and cos A sec A = 1, LHS = (sin²A + cos²A) + 2 + 2 + cosec²A + sec²A = 1 + 4 + (1 + cot²A) + (1 + tan²A) = 7 + tan²A + cot²A = RHS."
      }
    ],
    "examWatchOut": "In Heights and Distances problems, always draw the horizontal reference line at the observer's eye level when marking an angle of depression; marking the angle against the vertical tower wall instead of the horizontal is the most common error.",
    "pdfUrl": "/revision/cheat-sheets/10/maths/trigonometry.pdf"
  },
  {
    "chapterSlug": "statistics-10",
    "chapterName": "Statistics and Probability",
    "classLevel": 10,
    "subjectId": "maths-10",
    "subjectName": "Maths",
    "subjectSlug": "maths",
    "subtitle": "Grouped Central Tendency (Mean, Median, Mode), Empirical Formula, and Classical Probability",
    "overview": "Statistics summarizes grouped frequency distributions into single representative measures of central tendency—Mean (average), Mode (most frequent value), and Median (middle positional value)—while classical Probability quantifies the likelihood of an event E on a scale from 0 to 1.",
    "formulas": [
      {
        "label": "Class Mark (Midpoint)",
        "expr": "xᵢ = (Upper Class Limit + Lower Class Limit) / 2",
        "note": "Class size h = Upper Limit − Lower Limit."
      },
      {
        "label": "Mean of Grouped Data",
        "expr": "Direct: x̄ = Σ(fᵢxᵢ) / Σfᵢ;   Assumed Mean: x̄ = a + Σ(fᵢdᵢ) / Σfᵢ   (dᵢ = xᵢ − a)",
        "note": "Step-deviation: x̄ = a + [Σ(fᵢuᵢ) / Σfᵢ] × h."
      },
      {
        "label": "Mode of Grouped Data",
        "expr": "Mode = l + [ (f₁ − f₀) / (2f₁ − f₀ − f₂) ] × h",
        "note": "Modal class has max frequency f₁; f₀ = preceding, f₂ = succeeding."
      },
      {
        "label": "Median of Grouped Data",
        "expr": "Median = l + [ (N/2 − cf) / f ] × h",
        "note": "N = Σfᵢ; cf = cumulative frequency of class BEFORE median class."
      },
      {
        "label": "Empirical Central Tendency Formula",
        "expr": "3 Median = Mode + 2 Mean   (Mode = 3 Median − 2 Mean)",
        "note": "Connects Mean, Median, and Mode directly."
      },
      {
        "label": "Classical Probability",
        "expr": "P(E) = Favourable Outcomes n(E) / Total Outcomes n(S);   P(E) + P(not E) = 1",
        "note": "0 ≤ P(E) ≤ 1."
      }
    ],
    "tableTitle": "Grouped Data Formulas and Classical Probability Rules for Board Calculations",
    "tableHeaders": [
      "Measure",
      "Standard Formula",
      "Symbol Definitions",
      "Key Prerequisite Step"
    ],
    "tableRows": [
      [
        "Mean (Direct / Assumed)",
        "x̄ = Σ(fᵢxᵢ)/Σfᵢ  or  a + Σ(fᵢdᵢ)/Σfᵢ",
        "xᵢ = (upper + lower)/2, dᵢ = xᵢ − a",
        "Compute class marks xᵢ for each interval"
      ],
      [
        "Mode (Grouped Data)",
        "Mode = l + [(f₁ − f₀) / (2f₁ − f₀ − f₂)] × h",
        "l = lower limit of modal class, f₁ = max freq",
        "Identify modal class with highest frequency f₁"
      ],
      [
        "Median (Grouped Data)",
        "Median = l + [(N/2 − cf) / f] × h",
        "N = Σfᵢ, cf = cumulative freq of preceding class",
        "Locate median class where cumulative freq ≥ N/2"
      ],
      [
        "Empirical Relationship",
        "Mode = 3 Median − 2 Mean",
        "Connects all 3 central tendency measures",
        "Memorize exact coefficients: 3 Median minus 2 Mean"
      ],
      [
        "Classical Probability",
        "P(E) = n(E) / n(S),  P(E) + P(not E) = 1",
        "0 ≤ P(E) ≤ 1 for every event E",
        "Count total equally likely outcomes n(S)"
      ]
    ],
    "keyPoints": [
      {
        "title": "Ensuring Continuous Class Intervals",
        "detail": "While the Mean only depends on class midpoints xᵢ, both the Median and Mode formulas require strictly continuous (inclusive-to-exclusive) class boundaries. If intervals are discontinuous (e.g., 11–15, 16–20), subtract 0.5 from every lower limit and add 0.5 to every upper limit (10.5–15.5, 15.5–20.5) before reading l."
      },
      {
        "title": "Preceding Cumulative Frequency in Median",
        "detail": "In the median formula Median = l + [(N/2 − cf)/f] × h, the frequency f belongs to the median class itself, whereas cf is strictly the cumulative frequency of the class immediately preceding the median class."
      },
      {
        "title": "Standard Probability Sample Spaces",
        "detail": "Know the four standard board sample spaces cold: (1) Two coins: {HH, HT, TH, TT} (4 outcomes); (2) Three coins: 8 outcomes; (3) Pair of dice: 6 × 6 = 36 ordered pairs (6 doublets); (4) Standard deck of 52 cards: 26 red (13 hearts, 13 diamonds), 26 black (13 spades, 13 clubs), 12 face cards (4 Jacks, 4 Queens, 4 Kings), and 4 Aces."
      },
      {
        "title": "Complementary Events and 'At Least One'",
        "detail": "Since P(E) + P(Ē) = 1, the probability of 'at least one head' when tossing coins is most easily found as 1 − P(no heads) = 1 − P(all tails). Impossible events have P(E) = 0; sure (certain) events have P(E) = 1."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "If the Mean and Median of a frequency distribution are 24 and 26 respectively, find its Mode.",
        "solution": "Using the empirical relation Mode = 3 Median − 2 Mean, we obtain Mode = 3(26) − 2(24) = 78 − 48 = 30."
      },
      {
        "tag": "Two-Dice Probability",
        "marks": 3,
        "question": "Two dice are rolled simultaneously. Find the probability of getting a sum of 8.",
        "solution": "Total outcomes n(S) = 36. Favourable pairs giving sum 8 are {(2,6), (3,5), (4,4), (5,3), (6,2)}, so n(E) = 5. Thus P(sum = 8) = 5/36."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "Two dice are thrown at the same time. What is the probability that (i) the sum of the two numbers appearing on the top of the dice is 8, and (ii) both dice show the same number (a doublet)?",
        "solution": "Total possible outcomes when throwing two dice is n(S) = 6 × 6 = 36. (i) Outcomes with sum 8 are {(2,6), (3,5), (4,4), (5,3), (6,2)} → 5 outcomes, so P(sum = 8) = 5/36. (ii) Doublet outcomes are {(1,1), (2,2), (3,3), (4,4), (5,5), (6,6)} → 6 outcomes, so P(doublet) = 6/36 = 1/6."
      }
    ],
    "examWatchOut": "Aces are NOT face cards! A deck of 52 cards has 12 face cards (Jack, Queen, King of 4 suits) and 16 honour cards (face cards + 4 Aces).",
    "pdfUrl": "/revision/cheat-sheets/10/maths/statistics-10.pdf"
  },
  {
    "chapterSlug": "chemical-reactions",
    "chapterName": "Chemical Reactions and Equations",
    "classLevel": 10,
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "subtitle": "Law of Conservation of Mass, Reaction Classifications, Redox Processes, Corrosion, and Rancidity",
    "overview": "A chemical reaction rearranges atoms by breaking existing chemical bonds in reactants and forming new bonds in products. In accordance with the Law of Conservation of Mass, atoms are neither created nor destroyed, so every skeletal chemical equation must be balanced with integer stoichiometric coefficients and physical state symbols: (s), (l), (g), and (aq).",
    "formulas": [
      {
        "label": "Combination — Slaking of Lime",
        "expr": "CaO(s) [Quicklime] + H₂O(l) → Ca(OH)₂(aq) [Slaked lime] + Heat",
        "note": "Vigorous exothermic combination reaction."
      },
      {
        "label": "Whitewashing Shine Reaction",
        "expr": "Ca(OH)₂(aq) + CO₂(g) → CaCO₃(s) [Marble finish] + H₂O(l)",
        "note": "Forms shiny calcium carbonate layer on walls in 2–3 days."
      },
      {
        "label": "Thermal Decomposition of Limestone",
        "expr": "CaCO₃(s) --(Heat)--> CaO(s) + CO₂(g)",
        "note": "Endothermic decomposition used in cement manufacture."
      },
      {
        "label": "Thermal Decomposition of Ferrous Sulphate",
        "expr": "2FeSO₄(s) [Green] --(Heat)--> Fe₂O₃(s) [Brown] + SO₂(g) + SO₃(g)",
        "note": "Emits smell of burning sulphur."
      },
      {
        "label": "Thermal Decomposition of Lead Nitrate",
        "expr": "2Pb(NO₃)₂(s) --(Heat)--> 2PbO(s) [Yellow] + 4NO₂(g) [Brown fumes] + O₂(g)",
        "note": "Diagnostic brown fumes of nitrogen dioxide."
      },
      {
        "label": "Photolytic Decomposition & Double Displacement",
        "expr": "2AgCl(s) --(Sunlight)--> 2Ag(s) + Cl₂(g);   Na₂SO₄(aq) + BaCl₂(aq) → BaSO₄(s)↓ + 2NaCl(aq)",
        "note": "AgCl/AgBr used in B&W photography; BaSO₄ is a white precipitate."
      }
    ],
    "tableTitle": "Classification of Chemical Reactions with Diagnostic CBSE Board Equations",
    "tableHeaders": [
      "Reaction Type",
      "General Pattern",
      "Canonical Board Chemical Equation",
      "Key Observable Change / Note"
    ],
    "tableRows": [
      [
        "Combination",
        "A + B → AB",
        "CaO(s) + H₂O(l) → Ca(OH)₂(aq) + Heat",
        "Quicklime slaking; vigorous exothermic hissing"
      ],
      [
        "Thermal Decomposition",
        "AB --(Heat)--> A + B",
        "CaCO₃(s) --(Heat)--> CaO(s) + CO₂(g)",
        "Endothermic; limestone to quicklime for cement"
      ],
      [
        "Photolytic Decomposition",
        "AB --(Sunlight)--> A + B",
        "2AgCl(s) --(Sunlight)--> 2Ag(s) + Cl₂(g)",
        "White AgCl turns grey; used in B&W photography"
      ],
      [
        "Displacement",
        "A + BC → AC + B",
        "Fe(s) + CuSO₄(aq) → FeSO₄(aq) + Cu(s)",
        "Blue CuSO₄ fades to pale green; brown Cu coat"
      ],
      [
        "Double Displacement",
        "AB + CD → AD↓ + CB",
        "Na₂SO₄(aq) + BaCl₂(aq) → BaSO₄(s)↓ + 2NaCl(aq)",
        "Immediate white insoluble precipitate of BaSO₄"
      ]
    ],
    "keyPoints": [
      {
        "title": "Three Must-Know Thermal Decompositions",
        "detail": "(1) Ferrous sulphate crystals (FeSO₄·7H₂O, green) lose water on heating to become dirty white, then decompose into reddish-brown ferric oxide (Fe₂O₃) with pungent smells of burning sulphur (SO₂ and SO₃): 2FeSO₄(s) → Fe₂O₃(s) + SO₂(g) + SO₃(g). (2) Lead nitrate [Pb(NO₃)₂] decomposes with crackling sound to yellow PbO and brown fumes of NO₂: 2Pb(NO₃)₂(s) → 2PbO(s) + 4NO₂(g) + O₂(g). (3) Electrolytic decomposition of water yields H₂ at cathode and O₂ at anode in a 2:1 volume ratio."
      },
      {
        "title": "Whitewashing Chemistry on Walls",
        "detail": "Slaked lime solution Ca(OH)₂(aq) applied to walls reacts slowly over 2–3 days with atmospheric CO₂(g) to form a thin, shiny white layer of calcium carbonate (marble, CaCO₃): Ca(OH)₂(aq) + CO₂(g) → CaCO₃(s) + H₂O(l)."
      },
      {
        "title": "Oxidation, Reduction, and Redox Agents",
        "detail": "Oxidation is the gain of oxygen or loss of hydrogen; Reduction is the loss of oxygen or gain of hydrogen. The substance that gets oxidized acts as the reducing agent, while the substance that gets reduced acts as the oxidizing agent."
      },
      {
        "title": "Corrosion and Rancidity Prevention",
        "detail": "Corrosion degrades metals via moisture and air (reddish-brown rust Fe₂O₃·xH₂O on iron, black Ag₂S on silver, green basic copper carbonate CuCO₃·Cu(OH)₂ on copper). Rancidity is the aerial oxidation of fats and oils causing foul smell and taste, prevented by flushing snack bags with unreactive nitrogen gas (N₂), adding antioxidants, or keeping food in airtight containers."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Identify the reaction type when calcium carbonate is heated to form calcium oxide and carbon dioxide.",
        "solution": "Because a single reactant (CaCO₃) breaks down on heating into two simpler products (CaO + CO₂), it is a thermal decomposition reaction (and is endothermic)."
      },
      {
        "tag": "Redox Identification",
        "marks": 3,
        "question": "In CuO + H₂ → Cu + H₂O, identify the substance oxidized, substance reduced, oxidizing agent, and reducing agent.",
        "solution": "H₂ gains oxygen to form H₂O, so H₂ is oxidized (and is the reducing agent). CuO loses oxygen to form Cu, so CuO is reduced (and is the oxidizing agent)."
      },
      {
        "tag": "CBSE Board 2-Mark PYQ",
        "marks": 2,
        "question": "Why does the colour of copper sulphate solution change when an iron nail is dipped in it? Write the balanced chemical equation.",
        "solution": "Iron is more reactive than copper, so it displaces copper from blue copper sulphate solution to form pale green iron(II) sulphate solution and a reddish-brown coating of copper metal on the nail (Displacement reaction): Fe(s) + CuSO₄(aq) [Blue] → FeSO₄(aq) [Pale green] + Cu(s)."
      }
    ],
    "examWatchOut": "Always name the exact reactant compound—not the isolated metal atom—when identifying the substance reduced or the oxidizing agent (e.g., write CuO, never just Cu).",
    "pdfUrl": "/revision/cheat-sheets/10/science/chemical-reactions.pdf"
  },
  {
    "chapterSlug": "acids-bases-salts",
    "chapterName": "Acids, Bases and Salts",
    "classLevel": 10,
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "subtitle": "Indicators, pH Scale, Chlor-Alkali Process, and Preparation & Uses of Industrial Salts",
    "overview": "Acids release hydrogen/hydronium ions (H⁺ or H₃O⁺) in aqueous solution, tasting sour and turning blue litmus red, whereas bases release hydroxide ions (OH⁻), tasting bitter, feeling soapy, and turning red litmus blue. Water-soluble bases are called alkalis, and neutralization between an acid and a base yields a salt plus water.",
    "formulas": [
      {
        "label": "Neutralization & pH Relation",
        "expr": "Acid + Base → Salt + H₂O;   pH = −log₁₀[H⁺]  (Neutral = 7, Acid < 7, Base > 7)",
        "note": "Tooth decay starts below pH 5.5; acid rain has pH < 5.6."
      },
      {
        "label": "Chlor-Alkali Process (Brine Electrolysis)",
        "expr": "2NaCl(aq) + 2H₂O(l) --(Electricity)--> 2NaOH(aq) + Cl₂(g) [Anode] + H₂(g) [Cathode]",
        "note": "Produces caustic soda, chlorine, and hydrogen."
      },
      {
        "label": "Bleaching Powder Preparation",
        "expr": "Ca(OH)₂(dry slaked lime) + Cl₂(g) → CaOCl₂ (Calcium oxychloride) + H₂O",
        "note": "Disinfects water and bleaches cotton/wood pulp."
      },
      {
        "label": "Baking Soda Preparation & Heating",
        "expr": "NaCl + H₂O + CO₂ + NH₃ → NH₄Cl + NaHCO₃;   2NaHCO₃ --(Heat)--> Na₂CO₃ + H₂O + CO₂",
        "note": "NaHCO₃ (sodium hydrogen carbonate) is a mild non-corrosive antacid."
      },
      {
        "label": "Washing Soda Formula",
        "expr": "Na₂CO₃ + 10H₂O → Na₂CO₃·10H₂O (Sodium carbonate decahydrate)",
        "note": "Removes permanent hardness of water."
      },
      {
        "label": "Plaster of Paris & Gypsum Hydration",
        "expr": "CaSO₄·2H₂O [Gypsum] --(373 K)--> CaSO₄·½H₂O [POP] + 1½H₂O",
        "note": "Mixing POP with water reforms hard gypsum mass in ~15–30 min."
      }
    ],
    "tableTitle": "Five Essential Industrial Compounds Derived from Common Salt (NaCl) for CBSE Exams",
    "tableHeaders": [
      "Common Name",
      "Chemical Name & Formula",
      "Preparation Equation",
      "Key Board Uses"
    ],
    "tableRows": [
      [
        "Caustic Soda",
        "Sodium hydroxide (NaOH)",
        "2NaCl(aq) + 2H₂O(l) --(Electrolysis)--> 2NaOH + Cl₂ + H₂",
        "Soaps, detergents, paper making, degreasing metals"
      ],
      [
        "Bleaching Powder",
        "Calcium oxychloride (CaOCl₂)",
        "Ca(OH)₂(dry) + Cl₂(g) → CaOCl₂ + H₂O",
        "Disinfecting drinking water, bleaching cotton/linen"
      ],
      [
        "Baking Soda",
        "Sodium hydrogen carbonate (NaHCO₃)",
        "NaCl + H₂O + CO₂ + NH₃ → NH₄Cl + NaHCO₃",
        "Antacid for stomach acidity, soda-acid fire extinguisher"
      ],
      [
        "Washing Soda",
        "Sodium carbonate decahydrate (Na₂CO₃·10H₂O)",
        "2NaHCO₃ --(Heat)--> Na₂CO₃ + H₂O + CO₂; + 10H₂O",
        "Removing permanent hardness of water, glass/soap industry"
      ],
      [
        "Plaster of Paris",
        "Calcium sulphate hemihydrate (CaSO₄·½H₂O)",
        "CaSO₄·2H₂O --(373 K)--> CaSO₄·½H₂O + 1½H₂O",
        "Setting fractured bones, casts, smooth wall surfaces"
      ]
    ],
    "keyPoints": [
      {
        "title": "pH Scale and Biological Thresholds",
        "detail": "The pH scale runs from 0 (strongly acidic) to 14 (strongly basic), with pH = 7 neutral. As [H⁺] increases, pH decreases. Key everyday thresholds: (1) Acid rain occurs when rainwater pH drops below 5.6; (2) Tooth decay starts when mouth pH falls below 5.5, corroding calcium hydroxyapatite enamel; (3) Bee stings and nettle hair inject methanoic (formic) acid, relieved by rubbing a mild base like baking soda."
      },
      {
        "title": "Dilution of Concentrated Acids is Highly Exothermic",
        "detail": "Always add concentrated acid slowly drop-by-drop into water with constant stirring—never add water to concentrated acid! Adding water directly into concentrated acid releases intense localized heat that turns water to steam explosively, splashing acid and cracking glass."
      },
      {
        "title": "Baking Soda vs. Baking Powder",
        "detail": "Baking soda is pure NaHCO₃. Baking powder is a mixture of baking soda (NaHCO₃) and a mild edible acid such as tartaric acid. When heated or mixed with water, NaHCO₃ + H⁺ → CO₂ + H₂O + sodium salt of acid; the CO₂ bubbles make cakes soft and spongy, while tartaric acid neutralizes the bitter taste of Na₂CO₃."
      },
      {
        "title": "Plaster of Paris Moisture Precaution",
        "detail": "Gypsum (CaSO₄·2H₂O) must be heated carefully at 373 K (100°C) to form Plaster of Paris (CaSO₄·½H₂O). Heating above 373 K drives off all water to form dead-burnt plaster (anhydrous CaSO₄), which will not set. POP must be stored in moisture-proof containers lest it rehydrate into hard gypsum."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "A solution turns red litmus paper blue. Its pH is most likely to be (A) 1, (B) 4, (C) 5, or (D) 10.",
        "solution": "Turning red litmus blue is a diagnostic property of a basic (alkaline) solution, which must have a pH greater than 7. Therefore, pH = 10 is correct."
      },
      {
        "tag": "Board PYQ 2022",
        "marks": 3,
        "question": "Give the chemical name and formula of baking soda and explain how it acts as an antacid.",
        "solution": "Baking soda is sodium hydrogen carbonate (NaHCO₃). Being a mild non-corrosive base, it neutralizes excess hydrochloric acid (HCl) in the stomach: NaHCO₃ + HCl → NaCl + H₂O + CO₂."
      },
      {
        "tag": "CBSE Board 2-Mark PYQ",
        "marks": 2,
        "question": "Why should Plaster of Paris be stored in a moisture-proof container? Write the chemical equation for the reaction involved.",
        "solution": "Plaster of Paris (CaSO₄·½H₂O) readily absorbs moisture from the atmosphere and hydrates to form a hard solid mass of gypsum (CaSO₄·2H₂O), rendering it useless for setting casts: CaSO₄·½H₂O + 1½H₂O → CaSO₄·2H₂O (Gypsum)."
      }
    ],
    "examWatchOut": "Dry HCl gas does not change the colour of dry blue litmus paper because H⁺ (H₃O⁺) ions are only dissociated in the presence of water.",
    "pdfUrl": "/revision/cheat-sheets/10/science/acids-bases-salts.pdf"
  },
  {
    "chapterSlug": "life-processes",
    "chapterName": "Life Processes",
    "classLevel": 10,
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "subtitle": "Autotrophic & Heterotrophic Nutrition, Cellular Respiration, Double Circulation, and Nephron Excretion",
    "overview": "Life processes are the fundamental maintenance functions—nutrition, respiration, internal transport (circulation), and excretion—that living organisms perform continuously to sustain cellular order, generate ATP energy, and remove toxic metabolic wastes.",
    "formulas": [
      {
        "label": "Overall Photosynthesis Equation",
        "expr": "6CO₂ + 12H₂O --(Sunlight & Chlorophyll)--> C₆H₁₂O₆ (Glucose) + 6O₂ + 6H₂O",
        "note": "Photolysis of water releases O₂; CO₂ is reduced to carbohydrate."
      },
      {
        "label": "Aerobic Cellular Respiration",
        "expr": "Glucose (6C) → Pyruvate (3C, in Cytoplasm) --(O₂ in Mitochondria)--> 6CO₂ + 6H₂O + 38 ATP",
        "note": "Complete breakdown yielding high energy."
      },
      {
        "label": "Anaerobic Fermentation in Yeast",
        "expr": "Glucose → Pyruvate --(No O₂, Yeast Cytoplasm)--> 2 Ethanol (C₂H₅OH, 2C) + 2CO₂ + 2 ATP",
        "note": "Used in brewing and bread making."
      },
      {
        "label": "Lack of Oxygen in Muscle Cells",
        "expr": "Glucose → Pyruvate --(Lack of O₂, Muscle Cytoplasm)--> 2 Lactic Acid (3C) + 2 ATP",
        "note": "Lactic acid buildup causes muscular cramps during sprints."
      },
      {
        "label": "Digestive Enzyme Summary",
        "expr": "Salivary Amylase: Starch→Maltose;  Pepsin/Trypsin: Proteins→Peptides;  Lipase: Emulsified Fats→Fatty Acids + Glycerol",
        "note": "Bile from liver emulsifies fats; villi in small intestine absorb nutrients."
      }
    ],
    "tableTitle": "Comparative Physiological Pathways in Nutrition, Respiration, and Circulation",
    "tableHeaders": [
      "Biological System",
      "Process / Structure",
      "Site / Location",
      "End Products & Key Functional Role"
    ],
    "tableRows": [
      [
        "Photosynthesis",
        "6CO₂ + 12H₂O --(Sunlight/Chlorophyll)--> C₆H₁₂O₆ + 6O₂ + 6H₂O",
        "Chloroplasts of leaf mesophyll",
        "Light energy captured by chlorophyll; splits H₂O, reduces CO₂ to glucose"
      ],
      [
        "Aerobic Respiration",
        "Glucose → Pyruvate (cytoplasm) → 6CO₂ + 6H₂O + 38 ATP",
        "Cytoplasm then Mitochondria",
        "Complete oxidation in presence of O₂; high energy yield"
      ],
      [
        "Anaerobic (Yeast)",
        "Glucose → Pyruvate → 2 Ethanol (C₂H₅OH) + 2CO₂ + 2 ATP",
        "Yeast cytoplasm (no O₂)",
        "Fermentation used in brewing and baking"
      ],
      [
        "Anaerobic (Muscle)",
        "Glucose → Pyruvate → 2 Lactic Acid (3-carbon) + 2 ATP",
        "Human skeletal muscle cells",
        "Occurs during vigorous sprinting when O₂ supply is insufficient; causes cramps"
      ],
      [
        "Human Digestion",
        "Villi in Small Intestine (receives bile & pancreatic juice)",
        "Small intestine mucosa",
        "Complete digestion of carbs→glucose, proteins→amino acids, fats→fatty acids + glycerol"
      ]
    ],
    "keyPoints": [
      {
        "title": "Three Steps of Photosynthesis and Stomatal Regulation",
        "detail": "(1) Absorption of light energy by chlorophyll; (2) Conversion of light energy to chemical energy and photolysis (splitting) of water molecules into hydrogen and oxygen; (3) Reduction of carbon dioxide to carbohydrates (glucose, stored as starch). Guard cells regulate stomatal opening by swelling when water flows into them and closing when they lose water."
      },
      {
        "title": "Human Alimentary Canal & Enzymes",
        "detail": "Salivary amylase in the mouth digests starch into maltose. Gastric glands in the stomach secrete HCl (creates acidic medium, kills bacteria, activates pepsin), pepsin (digests proteins), and mucus (protects stomach lining). Bile from the liver emulsifies large fat globules and makes chyme alkaline so pancreatic trypsin (proteins) and lipase (emulsified fats) can act in the small intestine, where finger-like villi provide a vast surface area for absorption."
      },
      {
        "title": "Double Circulation and Plant Transport",
        "detail": "In humans, blood passes through the heart twice per complete circuit: Pulmonary circulation (Right Ventricle → Lungs via pulmonary artery → Left Atrium via pulmonary vein) and Systemic circulation (Left Ventricle → Body organs via aorta → Right Atrium via vena cava). Complete separation of oxygenated and deoxygenated blood in a 4-chambered heart supplies high energy to maintain constant body temperature. In plants, xylem transports water and minerals upward via root pressure and transpiration pull, while phloem translocates soluble products of photosynthesis bidirectionally using ATP."
      },
      {
        "title": "Urine Formation in the Nephron",
        "detail": "Each kidney contains ~1 million nephrons performing three steps: (1) Glomerular ultrafiltration in Bowman's capsule under high blood pressure; (2) Selective reabsorption of glucose, amino acids, salts, and water along the tubular coil; and (3) Tubular secretion of urea and excess ions into the collecting duct."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Question of the Day & PYQ",
        "marks": 2,
        "question": "A healthy plant is kept in a dark room for several days and watered daily, yet it weakens and wilts. Why?",
        "solution": "Without sunlight, chlorophyll cannot carry out photosynthesis to synthesize glucose. The plant gradually consumes its stored starch reserves for cellular respiration, runs out of energy, and wilts despite having water."
      },
      {
        "tag": "Board PYQ 2023",
        "marks": 3,
        "question": "Which organ absorbs most of the digested food in humans, and how is it adapted?",
        "solution": "The small intestine. Its inner lining bears millions of finger-like projections called villi, which vastly increase the surface area for absorption and are richly supplied with blood capillaries."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "Explain the three pathways of breakdown of glucose in living organisms (Aerobic, Yeast anaerobic, and Muscle cell lack of oxygen).",
        "solution": "In all pathways, 6-carbon glucose is first broken down in the cytoplasm into 3-carbon pyruvate + energy: (1) Presence of O₂ (in mitochondria): Pyruvate → CO₂ + H₂O + 38 ATP; (2) Absence of O₂ (in yeast): Pyruvate → Ethanol (2C) + CO₂ + 2 ATP; (3) Lack of O₂ (in human muscle cells during vigorous exercise): Pyruvate → Lactic acid (3C) + 2 ATP."
      }
    ],
    "examWatchOut": "Arteries always carry blood away from the heart (thick elastic walls), and veins carry blood toward the heart (have valves). The pulmonary artery is the sole artery carrying deoxygenated blood, and the pulmonary vein is the sole vein carrying oxygenated blood.",
    "pdfUrl": "/revision/cheat-sheets/10/science/life-processes.pdf"
  },
  {
    "chapterSlug": "light",
    "chapterName": "Light, Reflection and Refraction",
    "classLevel": 10,
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "subtitle": "Spherical Mirrors, Snell's Law of Refraction, Refractive Index, Thin Lenses, and Lens Power",
    "overview": "Light travels in straight lines in a homogeneous medium, reflects off polished surfaces with equal angles of incidence and reflection, and refracts (bends) when crossing the boundary between two media of different optical densities due to a change in propagation speed.",
    "formulas": [
      {
        "label": "Law of Reflection",
        "expr": "Angle of Incidence ∠i = Angle of Reflection ∠r",
        "note": "Incident ray, reflected ray, and normal lie in the same plane."
      },
      {
        "label": "Spherical Mirror Formula & Magnification",
        "expr": "1 / v + 1 / u = 1 / f   (f = R / 2);     m = h' / h = −v / u",
        "note": "Concave mirror: f < 0; Convex mirror: f > 0; u is always negative."
      },
      {
        "label": "Snell's Law & Refractive Index",
        "expr": "n₂₁ = sin i / sin r = v₁ / v₂;     Absolute n = c / v   (c = 3 × 10⁸ m/s)",
        "note": "Optically denser medium has larger n and slower light speed v."
      },
      {
        "label": "Thin Lens Formula & Magnification",
        "expr": "1 / v − 1 / u = 1 / f;     m = h' / h = +v / u",
        "note": "Convex (converging) lens: f > 0; Concave (diverging) lens: f < 0."
      },
      {
        "label": "Power of a Lens & Combination",
        "expr": "P = 1 / f(in metres) = 100 / f(in cm)  [SI Unit: Dioptre (D)];     P_net = P₁ + P₂",
        "note": "Convex lens has positive power (+D); concave lens has negative power (−D)."
      }
    ],
    "tableTitle": "Mirror vs. Lens Formulas, Cartesian Sign Conventions, and Image Nature Summary",
    "tableHeaders": [
      "Optical Element",
      "Governing Formula",
      "Magnification Formula",
      "Focal Length Sign (Cartesian Convention)"
    ],
    "tableRows": [
      [
        "Concave Mirror (Converging)",
        "1/v + 1/u = 1/f  (R = 2f)",
        "m = h'/h = −v/u",
        "f is NEGATIVE (−); forms real & inverted images (except u < |f|)"
      ],
      [
        "Convex Mirror (Diverging)",
        "1/v + 1/u = 1/f  (R = 2f)",
        "m = h'/h = −v/u",
        "f is POSITIVE (+); always forms virtual, erect, diminished image"
      ],
      [
        "Convex Lens (Converging)",
        "1/v − 1/u = 1/f",
        "m = h'/h = +v/u",
        "f is POSITIVE (+); P = +1/f(m) is positive in dioptres (D)"
      ],
      [
        "Concave Lens (Diverging)",
        "1/v − 1/u = 1/f",
        "m = h'/h = +v/u",
        "f is NEGATIVE (−); always forms virtual, erect, diminished image"
      ],
      [
        "Snell's Law & Refractive Index",
        "sin i / sin r = n₂₁ = v₁/v₂",
        "n = c / v (c = 3 × 10⁸ m/s)",
        "Rarer → Denser bends toward normal; Denser → Rarer bends away"
      ]
    ],
    "keyPoints": [
      {
        "title": "Laws of Reflection and Refraction",
        "detail": "Law of Reflection: (1) The angle of incidence is always equal to the angle of reflection (∠i = ∠r); (2) The incident ray, reflected ray, and normal at the point of incidence all lie in the same plane. Snell's Law of Refraction: The ratio of the sine of the angle of incidence to the sine of the angle of refraction is constant for a given pair of media and wavelength (sin i / sin r = n₂₁)."
      },
      {
        "title": "Why a Partially Immersed Spoon or Pencil Looks Bent",
        "detail": "Light rays travelling from the submerged part of the spoon move from optically denser water into optically rarer air, so they speed up and bend away from the normal (refraction). When our eyes trace these refracted rays backward in straight lines, the submerged tip appears raised above its actual depth."
      },
      {
        "title": "New Cartesian Sign Convention",
        "detail": "Place the optical centre O or pole P at the origin with incident light travelling from left to right: (1) Object distance u is ALWAYS negative (−); (2) Concave mirror and concave lens have negative focal length (f < 0), while convex mirror and convex lens have positive focal length (f > 0); (3) Positive magnification (m > 0) means a virtual and erect image; negative magnification (m < 0) means a real and inverted image."
      },
      {
        "title": "Power of a Lens and Practical Applications",
        "detail": "The power of a lens is the reciprocal of its focal length expressed in metres: P = 1/f(in m) = 100/f(in cm). Its SI unit is the dioptre (D), where 1 D = 1 m⁻¹. For lenses in contact, P = P₁ + P₂. Concave mirrors are used in torches, headlights, shaving mirrors, and dentist mirrors; convex mirrors are used as vehicle rear-view mirrors because they always produce an erect, diminished image over a wide field of view."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "State the law of reflection in one line and give the SI unit of the power of a lens.",
        "solution": "According to the law of reflection, the angle of incidence is equal to the angle of reflection (∠i = ∠r). The SI unit of the power of a lens is the dioptre (D)."
      },
      {
        "tag": "Lens Numerical",
        "marks": 3,
        "question": "An object is placed 30 cm in front of a concave lens of focal length 15 cm. Find the position and magnification of the image.",
        "solution": "Here u = −30 cm and f = −15 cm (concave lens). Using 1/v − 1/u = 1/f gives 1/v = 1/f + 1/u = −1/15 + (−1/30) = −3/30 = −1/10, so v = −10 cm. Magnification m = v/u = (−10)/(−30) = +1/3 (+0.33, virtual, erect, and diminished)."
      },
      {
        "tag": "CBSE Board 3-Mark Numerical",
        "marks": 3,
        "question": "An object 4 cm in height is placed at 15 cm in front of a concave mirror of focal length 10 cm. At what distance from the mirror should a screen be placed to obtain a sharp image, and what is the height of the image?",
        "solution": "Given h = +4 cm, u = −15 cm, f = −10 cm (concave mirror). Using 1/v + 1/u = 1/f ⇒ 1/v = 1/(−10) − 1/(−15) = −1/10 + 1/15 = (−3 + 2)/30 = −1/30 ⇒ v = −30 cm (screen placed 30 cm in front of mirror). Magnification m = h'/h = −v/u ⇒ h' = −(−30)/(−15) × 4 = −2 × 4 = −8 cm (real, inverted, 8 cm tall)."
      }
    ],
    "examWatchOut": "Notice the sign flips between mirrors and lenses: the mirror formula has a plus sign (1/v + 1/u = 1/f) with m = −v/u, whereas the lens formula has a minus sign (1/v − 1/u = 1/f) with m = +v/u.",
    "pdfUrl": "/revision/cheat-sheets/10/science/light.pdf"
  },
  {
    "chapterSlug": "electricity",
    "chapterName": "Electricity",
    "classLevel": 10,
    "subjectId": "science-10",
    "subjectName": "Science",
    "subjectSlug": "science",
    "subtitle": "Electric Current, Potential Difference, Ohm's Law, Resistivity, Series/Parallel Networks, and Joule's Heating",
    "overview": "Electric current I is the rate of flow of electric charge Q through a cross-section of a conductor (I = Q/t), driven by an electric potential difference V maintained by a cell or battery. Conventional current flows from the positive terminal to the negative terminal, opposite to the drift of free electrons.",
    "formulas": [
      {
        "label": "Electric Current & Potential Difference",
        "expr": "I = Q / t = n·e / t  [Ampere, A];     V = W / Q  [Volt, V]",
        "note": "e = 1.6 × 10⁻¹⁹ C; Ammeter in series, Voltmeter in parallel."
      },
      {
        "label": "Ohm's Law & Resistance Geometry",
        "expr": "V = I · R;     R = ρ · (L / A)  [R in Ω, Resistivity ρ in Ω·m]",
        "note": "If wire is stretched n times (L' = nL), new resistance R' = n²R."
      },
      {
        "label": "Series vs. Parallel Equivalent Resistance",
        "expr": "Series: Rₛ = R₁ + R₂ + R₃;     Parallel: 1 / Rₚ = 1 / R₁ + 1 / R₂ + 1 / R₃",
        "note": "Series has same current I; Parallel has same potential difference V."
      },
      {
        "label": "Joule's Law of Heating",
        "expr": "H = I² · R · t = V · I · t = (V² / R) · t   [Joule, J]",
        "note": "Fuse wire (low melting point Pb-Sn alloy) works on Joule heating."
      },
      {
        "label": "Electric Power & Commercial Energy Unit",
        "expr": "P = V · I = I²R = V² / R  [Watt, W];     1 kWh (1 Unit) = 3.6 × 10⁶ J",
        "note": "Bill Units = [Power in Watts × Hours] / 1000."
      }
    ],
    "tableTitle": "Electrical Quantities, SI Units, Circuit Instruments, and Governing Equations",
    "tableHeaders": [
      "Physical Quantity",
      "Formula",
      "SI Unit & Symbol",
      "Circuit Connection / Key Property"
    ],
    "tableRows": [
      [
        "Electric Current (I)",
        "I = Q / t = n·e / t",
        "Ampere (A) = C/s",
        "Measured by Ammeter (low resistance, connected in SERIES)"
      ],
      [
        "Potential Difference (V)",
        "V = W / Q",
        "Volt (V) = J/C",
        "Measured by Voltmeter (high resistance, connected in PARALLEL)"
      ],
      [
        "Ohm's Law & Resistance",
        "V = I·R  and  R = ρ·L / A",
        "Ohm (Ω); ρ in Ω·m",
        "R ∝ Length L, R ∝ 1/Area A; ρ depends only on material & temp"
      ],
      [
        "Series vs. Parallel R",
        "Rₛ = R₁ + R₂ + ...;  1/Rₚ = 1/R₁ + 1/R₂ + ...",
        "Ohm (Ω)",
        "Series: same current I; Parallel: same voltage V across branches"
      ],
      [
        "Joule's Heating & Power",
        "H = I²Rt = VIt;  P = VI = I²R = V²/R",
        "Joule (J); Watt (W)",
        "Commercial energy unit: 1 kWh = 1 unit = 3.6 × 10⁶ J"
      ]
    ],
    "keyPoints": [
      {
        "title": "Statement of Ohm's Law",
        "detail": "At constant temperature and physical conditions, the potential difference V across the ends of a metallic conductor is directly proportional to the electric current I flowing through it: V ∝ I, or V = I·R, where R is the resistance of the conductor. The V–I graph for an ohmic conductor is a straight line passing through the origin."
      },
      {
        "title": "Wire Stretching vs. Cutting Rules",
        "detail": "Electrical resistivity ρ (ohm-metre) is an intrinsic material property that does NOT change when a wire's length or cross-sectional area is altered. However, if a wire of resistance R is stretched to n times its original length (L' = nL), its cross-sectional area shrinks to A' = A/n to conserve volume, so its new resistance increases by n²: R' = n²R."
      },
      {
        "title": "Why Domestic Appliances Are Connected in Parallel",
        "detail": "Domestic circuits use parallel connections rather than series because: (1) Each appliance receives the full 220 V mains potential difference; (2) Each appliance can be switched on or off independently without breaking the circuit for others; and (3) Equivalent resistance decreases in parallel, allowing high-power devices (geysers, AC) and low-power bulbs to draw their required currents safely."
      },
      {
        "title": "Joule's Law of Heating, Alloys, Tungsten, and Fuses",
        "detail": "Heat produced in a resistor is directly proportional to I², R, and time t (H = I²Rt). Heating elements (toasters, irons) use alloys like nichrome because alloys have high resistivity and do not oxidize (burn) readily at red-hot temperatures. Filament bulbs use tungsten due to its extremely high melting point (3380°C) filled with inert N₂/Ar gas. Electric fuses use a low-melting-point lead-tin alloy wire in series with the live wire to melt and break the circuit if current exceeds a safe rating."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Two resistors of 4 Ω and 8 Ω are connected in series across a 12 V battery. Find the total current in the circuit and the voltage across the 8 Ω resistor.",
        "solution": "Total series resistance Rₛ = 4 Ω + 8 Ω = 12 Ω. By Ohm's law, total current I = V / Rₛ = 12 V / 12 Ω = 1 A. Voltage across the 8 Ω resistor is V₈ = I × 8 Ω = 1 A × 8 Ω = 8 V."
      },
      {
        "tag": "Commercial Energy Cost",
        "marks": 3,
        "question": "An electric heater rated 1500 W operates for 4 hours daily for 30 days. Calculate the energy consumed in commercial units (kWh) and its cost at ₹5 per unit.",
        "solution": "Power P = 1500 W = 1.5 kW. Total time t = 4 × 30 = 120 h. Energy E = P × t = 1.5 kW × 120 h = 180 kWh (180 units). Total cost = 180 × ₹5 = ₹900."
      },
      {
        "tag": "CBSE Board 3-Mark Numerical",
        "marks": 3,
        "question": "A copper wire has diameter 0.5 mm and resistivity of 1.6 × 10⁻⁸ Ω·m. What will be the length of this wire to make its resistance 10 Ω?",
        "solution": "Radius r = 0.25 mm = 2.5 × 10⁻⁴ m. Cross-sectional area A = πr² = 3.14 × (2.5 × 10⁻⁴)² = 1.9625 × 10⁻⁷ m². Using R = ρL/A ⇒ L = R·A / ρ = (10 × 1.9625 × 10⁻⁷) / (1.6 × 10⁻⁸) ≈ 122.7 metres."
      }
    ],
    "examWatchOut": "When comparing heat or power in series circuits, use P = I²R (since I is constant); when comparing appliances in parallel across the same mains voltage, use P = V²/R (since V is constant).",
    "pdfUrl": "/revision/cheat-sheets/10/science/electricity.pdf"
  },
  {
    "chapterSlug": "nationalism-india",
    "chapterName": "Nationalism in India",
    "classLevel": 10,
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "subtitle": "Satyagraha, Non-Cooperation Movement (1920), Civil Disobedience Movement (1930), and Collective Belonging",
    "overview": "Modern Indian nationalism grew through anti-colonial mass struggles led by Mahatma Gandhi after 1915, uniting diverse social groups around the philosophy of Satyagraha (non-violent truth-force) through the Non-Cooperation-Khilafat Movement (1920–22) and the Civil Disobedience Movement (1930–34).",
    "formulas": [
      {
        "label": "Early Satyagrahas (1917–1918)",
        "expr": "1917 Champaran (Indigo) → 1917 Kheda (Peasant revenue) → 1918 Ahmedabad (Mill workers)",
        "note": "First mass applications of Satyagraha by Mahatma Gandhi in India."
      },
      {
        "label": "1919 Rowlatt Act & Jallianwala Bagh",
        "expr": "March 1919 Rowlatt Act (2-yr detention without trial) → 13 April 1919 Amritsar Massacre",
        "note": "General Dyer opened fire on peaceful Baisakhi crowd."
      },
      {
        "label": "Non-Cooperation-Khilafat Movement",
        "expr": "Sept 1920 Calcutta Congress → Dec 1920 Nagpur Adoption → Feb 1922 Chauri Chaura Halt",
        "note": "Boycott of titles, civil services, courts, schools, and foreign cloth."
      },
      {
        "label": "Lahore Congress & Dandi Salt March",
        "expr": "Dec 1929 Purna Swaraj (J. Nehru) → 12 Mar to 6 Apr 1930 Dandi March (240 miles, 78 volunteers)",
        "note": "Launched the Civil Disobedience Movement by breaking the salt law."
      },
      {
        "label": "Gandhi-Irwin Pact & Poona Pact",
        "expr": "5 March 1931 Gandhi-Irwin Pact (2nd Round Table) → Sept 1932 Poona Pact (Gandhiji & Dr. Ambedkar)",
        "note": "Reserved seats for Depressed Classes elected by general electorate."
      }
    ],
    "tableTitle": "Chronological Timeline of Landmark Events in the Indian National Movement (1915–1932)",
    "tableHeaders": [
      "Year / Date",
      "Historical Event",
      "Key Leaders / Site",
      "Historical Significance for Board Questions"
    ],
    "tableRows": [
      [
        "1917–1918",
        "Early Satyagrahas",
        "Champaran (Bihar), Kheda & Ahmedabad (Gujarat)",
        "Indigo planters (1917), peasant revenue relaxation (1917), cotton mill workers (1918)"
      ],
      [
        "March–April 1919",
        "Rowlatt Act & Jallianwala Bagh",
        "Amritsar (13 April 1919, General Dyer)",
        "Detention without trial for 2 years; Baisakhi massacre sparked nationwide outrage"
      ],
      [
        "Sept–Dec 1920",
        "Non-Cooperation Movement (NCM)",
        "Calcutta (Sept) & Nagpur (Dec 1920) Congress",
        "United Khilafat (Ali brothers) and Swaraj; boycott of foreign cloth, titles, courts"
      ],
      [
        "February 1922",
        "Chauri Chaura Incident",
        "Gorakhpur, UP (police station clash)",
        "Gandhiji called off NCM as the movement turned violent"
      ],
      [
        "Dec 1929 & Mar 1930",
        "Purna Swaraj & Dandi Salt March",
        "Lahore Congress (J. Nehru); Sabarmati to Dandi",
        "240-mile march (78 volunteers, 24 days, 6 April 1930) launched Civil Disobedience"
      ],
      [
        "September 1932",
        "Poona Pact",
        "Mahatma Gandhi and Dr. B.R. Ambedkar",
        "Reserved seats for Depressed Classes in provincial/central councils via general electorate"
      ]
    ],
    "keyPoints": [
      {
        "title": "Why Gandhiji Chose Salt as a Unifying Symbol",
        "detail": "Salt was consumed equally by the rich and the poor as an essential food item. The British government's monopoly over salt production and the heavy tax on it revealed the most oppressive face of colonial rule, allowing the 1930 Salt March to mobilize all classes simultaneously."
      },
      {
        "title": "Diverse Meanings of Swaraj in the Countryside",
        "detail": "Different groups interpreted Swaraj through their own grievances: (1) In Awadh, Baba Ramchandra led peasants against talukdars demanding reduction of revenue, abolition of begar (forced unpaid labour), and social boycott of oppressive landlords (nai-dhobi bandhs); (2) In the Gudem Hills of Andhra Pradesh, Alluri Sitarama Raju led a militant guerrilla movement against British forest closures; (3) In Assam, plantation workers defied the Inland Emigration Act of 1859 to return to their home villages."
      },
      {
        "title": "Non-Cooperation vs. Civil Disobedience",
        "detail": "In the Non-Cooperation Movement (1920–22), people refused to cooperate with British institutions (surrendering titles, boycotting schools, courts, legislative councils, and foreign cloth). In the Civil Disobedience Movement (1930–34), people were asked not only to refuse cooperation but also to actively break colonial laws (manufacturing salt, violating forest laws, refusing chaukidari and revenue taxes)."
      },
      {
        "title": "Cultural Symbols of Collective Belonging",
        "detail": "National identity was forged through iconic symbols: Bankim Chandra Chattopadhyay composed 'Vande Mataram' (later included in Anandamath) and created the first image of Bharat Mata; Abanindranath Tagore painted Bharat Mata as a calm, ascetic spiritual figure; Natesa Sastri published a four-volume collection of Tamil folk tales ('The Folklore of Southern India'); and the Swaraj tricolour flag with a spinning wheel at the centre symbolized self-help."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "In which year did Mahatma Gandhi launch the Non-Cooperation Movement, and at which Congress session was the programme formally adopted?",
        "solution": "The Non-Cooperation Movement was launched in 1920 and its full programme was formally adopted at the Nagpur session of the Indian National Congress in December 1920."
      },
      {
        "tag": "3-Mark Board Question",
        "marks": 3,
        "question": "Why did the Non-Cooperation Movement gradually slow down in the cities?",
        "solution": "(1) Khadi cloth was much more expensive than mass-produced British mill cloth, so poor people could not afford to boycott mill cloth indefinitely; (2) Alternative Indian educational institutions and courts were slow to come up, forcing students, teachers, and lawyers to trickle back to government schools and courts."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "How did the First World War help in the growth of the National Movement in India? Explain any three points.",
        "solution": "(1) Huge rise in defence expenditure financed by war loans and increasing taxes (customs duties raised and income tax introduced); (2) Prices of essential goods doubled between 1913 and 1918, causing extreme hardship to common people; (3) Forced recruitment of villagers into the British army and the 1918–20 crop failures + influenza epidemic (killing 12–13 million people) fueled widespread anti-colonial anger."
      }
    ],
    "examWatchOut": "Do not confuse the Calcutta Special Session (September 1920, where Gandhiji convinced leaders to start Non-Cooperation) with the Nagpur Session (December 1920, where the Non-Cooperation programme was finally adopted) or the Lahore Session (December 1929, Purna Swaraj).",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/nationalism-india.pdf"
  },
  {
    "chapterSlug": "resources-development",
    "chapterName": "Resources and Development",
    "classLevel": 10,
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "subtitle": "Sustainable Development, Resource Planning in India, Land Degradation, and Classification of Indian Soils",
    "overview": "Everything available in our environment that can be used to satisfy human needs—provided it is technologically accessible, economically feasible, and culturally acceptable—is termed a Resource. Because resources are unevenly distributed and finite, sustainable resource planning and soil conservation are critical national priorities.",
    "formulas": [
      {
        "label": "1992 Rio Earth Summit & Agenda 21",
        "expr": "June 1992 Rio de Janeiro (>100 nations) → Agenda 21 for Global Sustainable Development",
        "note": "Development meeting present needs without compromising future generations."
      },
      {
        "label": "3-Stage Resource Planning in India",
        "expr": "Stage 1: Survey/Map Inventory → Stage 2: Tech & Institutional Setup → Stage 3: Align with National Plan",
        "note": "Essential due to acute regional disparity in resource distribution."
      },
      {
        "label": "Alluvial Soil: Khadar vs. Bangar",
        "expr": "Bangar = Old alluvial (higher, kankar nodules);   Khadar = New alluvial (fine, renewed annually, more fertile)",
        "note": "Covers Northern Plains and Eastern Coastal Deltas (paddy, wheat, sugarcane)."
      },
      {
        "label": "Black Soil (Regur / Black Cotton Soil)",
        "expr": "Deccan Trap basaltic lava weathering → High clay moisture retention, rich in CaCO₃, Mg, potash",
        "note": "Ideal for cotton across Maharashtra, Saurashtra, Malwa, and MP."
      },
      {
        "label": "Land Degradation Causes by State",
        "expr": "Mining: Jharkhand, Chhattisgarh, Odisha;  Overgrazing: Gujarat, Rajasthan;  Over-irrigation: Punjab, Haryana",
        "note": "Conserved via contour ploughing, terrace farming, strip cropping, and shelter belts."
      }
    ],
    "tableTitle": "Major Soil Types of India: Formation, Nutrient Profile, Regional Distribution, and Crops",
    "tableHeaders": [
      "Soil Type",
      "Formation / Key Physical Trait",
      "Nutrient Profile",
      "Regions & Signature Crops"
    ],
    "tableRows": [
      [
        "Alluvial Soil",
        "Deposited by Indus, Ganga, Brahmaputra; Khadar (new, fertile) vs. Bangar (old, kankar)",
        "Rich in potash, phosphoric acid, lime",
        "Northern plains, eastern coastal deltas; paddy, wheat, sugarcane, pulses"
      ],
      [
        "Black Soil (Regur)",
        "Climatic weathering of Deccan basalt lava trap; clayey, high moisture retention, cracks in summer",
        "Rich in CaCO₃, Mg, potash, lime; poor in phosphorus",
        "Maharashtra, Saurashtra, Malwa, MP; ideal for Cotton (Black Cotton Soil)"
      ],
      [
        "Red and Yellow Soil",
        "Weathering of crystalline igneous rocks in low-rainfall Deccan margins; iron diffusion gives red colour",
        "Hydrated form looks yellow; responds well to fertilizers",
        "Odisha, Chhattisgarh, southern Western Ghats piedmont"
      ],
      [
        "Laterite Soil",
        "Intense leaching due to heavy tropical rain and alternating wet/dry seasons; acidic (pH < 6.0)",
        "Deficient in plant nutrients; humus-poor in semi-arid areas",
        "Karnataka, Kerala, Tamil Nadu hills (tea, coffee); red laterite for cashew nut"
      ],
      [
        "Arid & Forest Soils",
        "Arid: sandy, saline, kankar pan blocks infiltration; Forest: loamy/silty in valleys, coarse on upper slopes",
        "Arid lacks humus and moisture",
        "Western Rajasthan (cultivable after irrigation); Himalayan mountain belts"
      ]
    ],
    "keyPoints": [
      {
        "title": "Rio de Janeiro Earth Summit (1992) and Agenda 21",
        "detail": "In June 1992, more than 100 heads of state met in Rio de Janeiro, Brazil, for the first International Earth Summit to address environmental protection and socio-economic development. They adopted Agenda 21, a global blueprint for achieving Sustainable Development (development that meets the needs of the present without compromising the ability of future generations to meet their own needs). Gandhiji aptly warned: 'There is enough for everybody's need and not for any body's greed.'"
      },
      {
        "title": "Three Stages of Resource Planning in India",
        "detail": "(1) Identification and inventory of resources across regions through surveying, mapping, and qualitative/quantitative estimation; (2) Evolving a planning structure endowed with appropriate technology, skill, and institutional setup; and (3) Matching the resource development plans with overall national development plans."
      },
      {
        "title": "Regional Causes of Land Degradation in India",
        "detail": "Different states suffer land degradation from distinct activities: (1) Deforestation due to mining and quarrying in Jharkhand, Chhattisgarh, Madhya Pradesh, and Odisha; (2) Overgrazing in Gujarat, Rajasthan, Madhya Pradesh, and Maharashtra; and (3) Over-irrigation causing waterlogging, salinity, and alkalinity in Punjab, Haryana, and western Uttar Pradesh."
      },
      {
        "title": "Soil Erosion Forms and Conservation Methods",
        "detail": "Running water cuts deep channels through clayey soils called gullies (turning land into uncultivable badland, known as ravines in the Chambal basin) or washes away topsoil uniformly over a wide area (sheet erosion). Remedies include contour ploughing (ploughing along contour lines to decelerate water flow), terrace cultivation (Western and Central Himalayas), strip cropping (leaving grass strips between crops), and planting shelter belts of trees to stabilize sand dunes."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Which soil is also known as Regur soil and why is it ideal for growing cotton?",
        "solution": "Black soil is called Regur soil (or black cotton soil). Formed from basaltic lava flows in the Deccan Trap, it consists of extremely fine clayey material with a high capacity to hold moisture and develops deep cracks in hot weather that aid soil aeration."
      },
      {
        "tag": "Khadar vs. Bangar Distinction",
        "marks": 3,
        "question": "Distinguish between Khadar and Bangar alluvial soils.",
        "solution": "Bangar is old alluvial soil found higher above flood plains, containing calcareous nodules (kankar) and lower fertility. Khadar is new alluvial soil renewed almost every year by floods, consisting of finer, more fertile silt particles."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "Suggest any three measures of soil conservation in hilly, arid, and agricultural areas.",
        "solution": "(1) Contour Ploughing and Terrace Cultivation: Ploughing parallel to contour lines and cutting steps on steep slopes (Western and Central Himalayas) slows water runoff; (2) Strip Cropping: Leaving strips of grass to grow between crops breaks the force of the wind; (3) Shelter Belts: Planting rows of trees in lines checks wind velocity and stabilizes desert sand dunes in western India."
      }
    ],
    "examWatchOut": "Do not mix up the causes of land degradation between states: mining is the primary cause in Jharkhand/Odisha/Chhattisgarh, overgrazing in Gujarat/Rajasthan, and over-irrigation in Punjab/Haryana.",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/resources-development.pdf"
  },
  {
    "chapterSlug": "power-sharing",
    "chapterName": "Power Sharing",
    "classLevel": 10,
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "subtitle": "Belgium's Accommodation vs. Sri Lanka's Majoritarianism, Prudential & Moral Reasons, and Four Forms of Power Sharing",
    "overview": "In a diverse democracy, concentrating all political authority in one organ or majority community breeds alienation and civil strife. Intelligent sharing of power among legislature, executive, and judiciary—and across national, state, and local governments—is both a prudential safeguard for stability and the moral foundation of democracy.",
    "formulas": [
      {
        "label": "Belgium vs. Sri Lanka Ethnic Makeup",
        "expr": "Belgium: 59% Dutch (Flanders), 40% French (Wallonia), 1% German;   Sri Lanka: 74% Sinhala, 18% Tamil",
        "note": "In capital city Brussels, 80% spoke French and 20% spoke Dutch."
      },
      {
        "label": "Horizontal Power Sharing (Checks & Balances)",
        "expr": "Legislature  ⇄  Executive  ⇄  Judiciary   (All at the same level of government)",
        "note": "Each organ checks the others so none exercises unlimited power."
      },
      {
        "label": "Vertical Power Sharing (Federalism)",
        "expr": "Union (Central) Government  →  State Governments  →  Local Self-Government (Panchayats/Municipalities)",
        "note": "Constitutional division of powers between higher and lower levels."
      },
      {
        "label": "Prudential vs. Moral Reasons",
        "expr": "Prudential: Reduces social conflict & ensures stability;   Moral: Very spirit of democracy (citizen stake)",
        "note": "Core 3-mark board distinction."
      }
    ],
    "tableTitle": "Four Institutional Forms of Power Sharing in Modern Democracies",
    "tableHeaders": [
      "Form of Power Sharing",
      "Core Mechanism",
      "Institutional Entities Involved",
      "Indian / Global Example"
    ],
    "tableRows": [
      [
        "1. Horizontal Distribution",
        "Power shared among organs at the SAME level; system of Checks and Balances",
        "Legislature, Executive, and Judiciary",
        "Indian Parliament, Council of Ministers, and Supreme Court"
      ],
      [
        "2. Vertical Division (Federal)",
        "Power divided between higher and lower levels of government by constitution",
        "Union (Central), State, and Local (Panchayat/Municipality)",
        "Central, State, and 3rd-tier Panchayati Raj in India"
      ],
      [
        "3. Among Social Groups",
        "Constitutional and legal arrangements giving representation to weaker/minority groups",
        "Linguistic, religious, and socially disadvantaged groups",
        "Community Government in Belgium; Reserved constituencies in India"
      ],
      [
        "4. Political Parties & Movements",
        "Competition among parties and power-sharing pacts; influence of interest groups",
        "Coalition governments, trade unions, business/farmer groups",
        "NDA / UPA / INDIA coalition alliances at Centre and States"
      ]
    ],
    "keyPoints": [
      {
        "title": "Ethnic Composition of Belgium and Sri Lanka",
        "detail": "Belgium had 59% Dutch-speaking people in the Flemish region, 40% French-speaking people in Wallonia, and 1% German-speaking people, while in the capital Brussels 80% spoke French and 20% spoke Dutch. Sri Lanka had 74% Sinhala-speakers (mostly Buddhist) and 18% Tamil-speakers (13% Sri Lankan Tamils and 5% Indian Tamils), plus 7% Christians."
      },
      {
        "title": "Majoritarianism in Sri Lanka (1956 Act) and Civil War",
        "detail": "In 1956, the democratically elected Sinhala majority passed an Act recognizing Sinhala as the only official language, disregarding Tamil. Preferential university and government job policies and state protection for Buddhism alienated Sri Lankan Tamils, leading to demands for an independent Tamil Eelam and a devastating civil war (ended in 2009)."
      },
      {
        "title": "Four Elements of the Belgian Accommodation Model (1970–1993)",
        "detail": "Belgian leaders amended their constitution four times: (1) Equal number of Dutch- and French-speaking ministers in the Central Government; (2) Many powers of the Central Government transferred to regional governments of Flanders and Wallonia; (3) Brussels was given a separate government with equal representation for both communities; and (4) A third 'Community Government' elected by language speakers handled cultural, educational, and language issues."
      },
      {
        "title": "Prudential vs. Moral Reasons for Power Sharing",
        "detail": "Prudential Reason: Power sharing calculates gains and losses—it reduces the possibility of conflict between social groups, prevents the tyranny of the majority, and ensures the political stability and unity of the nation. Moral Reason: Power sharing is the very spirit of democracy; a legitimate government is one where citizens acquire a stake in the system through participation and consultation."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "What is the division of power between higher and lower levels of government (Union, State, Local) called?",
        "solution": "It is called the vertical division of power (or federal division of power)."
      },
      {
        "tag": "Board PYQ 2022",
        "marks": 3,
        "question": "Why is power sharing desirable in a democracy? Give one prudential and one moral reason.",
        "solution": "Prudentially, power sharing helps reduce the possibility of conflict between social groups and ensures political stability. Morally, power sharing is the very spirit of democracy because people have a right to be consulted on how they are to be governed."
      },
      {
        "tag": "CBSE Board 5-Mark Comparison",
        "marks": 5,
        "question": "Compare the ways in which the Belgians and the Sri Lankans have dealt with cultural and linguistic diversity.",
        "solution": "Sri Lanka adopted Majoritarianism (1956 Act making Sinhala the sole official language, preferential university/job policies, state protection to Buddhism), which alienated Sri Lankan Tamils and led to civil war. Conversely, Belgium adopted Accommodation (equal Dutch and French ministers in the central cabinet, regional powers to Flanders and Wallonia, equal representation in Brussels, and a Community Government), preserving national unity and peace."
      }
    ],
    "examWatchOut": "Always use the exact term 'Checks and Balances' for Horizontal distribution (Legislature, Executive, Judiciary at the same level) and 'Federal division of power' for Vertical division (Central, State, Local levels).",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/power-sharing.pdf"
  },
  {
    "chapterSlug": "development-economics",
    "chapterName": "Development",
    "classLevel": 10,
    "subjectId": "social-science-10",
    "subjectName": "Social Science",
    "subjectSlug": "social-science",
    "subtitle": "Per Capita Income, World Bank vs. UNDP Human Development Index (HDI), Public Facilities, and Sustainability",
    "overview": "Economic development encompasses not merely rising average income, but comprehensive improvements in human well-being—health, education, equality, security, and dignity—while safeguarding non-renewable environmental resources for future generations.",
    "formulas": [
      {
        "label": "Per Capita Income (World Bank Criterion)",
        "expr": "Per Capita Income (Average Income) = Total National Income ÷ Total Population",
        "note": "Used in World Development Reports; hides income inequality."
      },
      {
        "label": "UNDP Human Development Index (HDI)",
        "expr": "HDI = Composite of Per Capita Income (US$) + Life Expectancy at Birth + Education (Literacy & Enrolment)",
        "note": "Published by UNDP in the Human Development Report (HDR)."
      },
      {
        "label": "Infant Mortality Rate (IMR) & Literacy",
        "expr": "IMR = Deaths of children < 1 year per 1,000 live births;   Literacy Rate = Literate population aged ≥ 7 yrs",
        "note": "Kerala has low IMR and high literacy due to strong public health & schooling."
      },
      {
        "label": "Body Mass Index (BMI)",
        "expr": "BMI = Weight in kg ÷ (Height in metres)²   [Undernourished: < 18.5;  Normal: 18.5–25;  Overweight: > 25]",
        "note": "Direct nutritional status calculation for board numericals."
      }
    ],
    "tableTitle": "World Bank vs. UNDP (Human Development Report) Country Comparison Framework",
    "tableHeaders": [
      "Comparison Dimension",
      "World Bank (World Development Report)",
      "UNDP (Human Development Report - HDR)",
      "Key Analytical Limitation / Strength"
    ],
    "tableRows": [
      [
        "Primary Criterion",
        "Per Capita Income (Average Income) only",
        "Composite Human Development Index (HDI)",
        "Average income hides extreme income inequality"
      ],
      [
        "Formula / Indicators",
        "Total National Income ÷ Total Population (in US$)",
        "Per Capita Income + Life Expectancy + Education (Literacy & Gross Enrolment)",
        "HDI captures real quality of life, health, and schooling"
      ],
      [
        "Classification Output",
        "High-income, Middle-income, and Low-income countries",
        "HDI Rank (1 to 190+ countries globally)",
        "Kerala outranks higher-income states due to low IMR & high literacy"
      ],
      [
        "Health & Nutrition Metrics",
        "Infant Mortality Rate (IMR): deaths <1 yr per 1,000 live births",
        "Body Mass Index (BMI) = Weight (kg) ÷ [Height (m)]²",
        "BMI < 18.5 indicates undernourished; BMI > 25 indicates overweight"
      ]
    ],
    "keyPoints": [
      {
        "title": "Different Persons Have Different and Conflicting Developmental Goals",
        "detail": "What represents development for one group may be destructive for another. For example, industrialists may demand more large dams to generate hydroelectricity, whereas tribal communities and farmers whose lands are submerged prefer small check dams or rehabilitation."
      },
      {
        "title": "Why Per Capita Income Alone Is an Inadequate Measure",
        "detail": "While Per Capita Income (Total National Income divided by Total Population) is useful for comparing countries of different population sizes, it masks how income is distributed. Two countries with the exact same average income of ₹10,000 can have vastly different societies if one distributes income equitably among citizens while the other concentrates 90% of wealth in one person."
      },
      {
        "title": "Why Money in Your Pocket Cannot Buy All Goods and Services",
        "detail": "Individual income cannot purchase a pollution-free atmosphere, unadulterated medicines, or protection from infectious diseases unless the whole community takes collective preventive steps. States like Kerala achieve much lower Infant Mortality Rates (IMR) and higher Net Attendance Ratios than higher-per-capita-income states because of strong public distribution systems (PDS), public healthcare, and universal schooling."
      },
      {
        "title": "Sustainability of Development",
        "detail": "Groundwater is a renewable resource that is replenished by nature, but in nearly one-third of India (especially agriculturally prosperous regions of Punjab and Western UP), we are overusing more groundwater than rain replenishes. Crude oil reserves are non-renewable resources with a fixed stock that will be exhausted within a few decades unless renewable energy is adopted."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Which criterion is used by the World Bank in its World Development Reports to classify countries, and what is its main limitation?",
        "solution": "The World Bank uses Per Capita Income (average income). Its main limitation is that it hides disparities in income distribution and ignores non-material indicators like health and education."
      },
      {
        "tag": "BMI Calculation",
        "marks": 3,
        "question": "An adult weighs 54 kg and is 1.50 m tall. Calculate their BMI and nutritional status.",
        "solution": "BMI = Weight (kg) / [Height (m)]² = 54 / (1.50 × 1.50) = 54 / 2.25 = 24.0 kg/m². Since 24.0 lies between 18.5 and 25, the adult is adequately nourished."
      },
      {
        "tag": "CBSE Board 3-Mark PYQ",
        "marks": 3,
        "question": "'Money in your pocket cannot buy all the goods and services that you may need to live well.' Justify this statement with three examples.",
        "solution": "(1) Individual money cannot buy a pollution-free environment or unadulterated medicines unless society enforces collective regulations; (2) Money cannot protect an individual from infectious diseases unless the community provides sanitation and vaccination; (3) Public facilities like government schools and the Public Distribution System (PDS) in states like Kerala enable high literacy and low infant mortality at much lower per capita cost."
      }
    ],
    "examWatchOut": "Define Infant Mortality Rate (IMR) precisely as the number of children that die before the age of ONE year as a proportion of 1,000 live children born in that particular year.",
    "pdfUrl": "/revision/cheat-sheets/10/social-science/development-economics.pdf"
  },
  {
    "chapterSlug": "reading-grammar-10",
    "chapterName": "Reading and Grammar",
    "classLevel": 10,
    "subjectId": "english-10",
    "subjectName": "English",
    "subjectSlug": "english",
    "subtitle": "Subject-Verb Concord, Reported Speech (Direct to Indirect), Tenses, Modals, Determiners, and Error Editing",
    "overview": "CBSE Class 10 English Language and Literature tests reading comprehension (discursive and case-based factual passages) alongside integrated grammar—focusing on Subject-Verb Concord, Reported Speech transformations, Tense consistency, Modals, and Determiners in editing and gap-filling tasks.",
    "formulas": [
      {
        "label": "Subject-Verb Concord: Neither/Either",
        "expr": "Neither A nor B / Either A or B / Not only A but also B  →  Verb agrees with CLOSER subject B",
        "note": "Example: Neither the teacher nor the students WERE present."
      },
      {
        "label": "Subject-Verb Concord: As Well As / Along With",
        "expr": "Subject A + as well as / along with / together with + B  →  Verb agrees with FIRST subject A",
        "note": "Example: The captain, along with his players, IS practising."
      },
      {
        "label": "Reported Speech: Tense Backshift",
        "expr": "Am/Is/Are → Was/Were;  Has/Have → Had;  V₁ → V₂;  V₂ → Had + V₃;  Will → Would;  Can → Could",
        "note": "Applies when reporting verb is in past (said, told, asked)."
      },
      {
        "label": "Reported Speech: Time & Place Shifts",
        "expr": "Now → Then;  Today → That day;  Yesterday → The previous day;  Tomorrow → The next day;  Here → There",
        "note": "This → That; These → Those; Ago → Before."
      },
      {
        "label": "Reported Speech: Questions & Commands",
        "expr": "Yes/No: asked + if/whether + Subject + Verb;   Wh-: asked + wh-word + Subject + Verb;   Command: told/advised + to + V₁",
        "note": "Never use question word-order (aux before subject) in indirect speech."
      }
    ],
    "tableTitle": "Core Grammar Transformation Rules for Subject-Verb Concord and Reported Speech",
    "tableHeaders": [
      "Grammar Domain",
      "Structural Pattern / Trigger",
      "Mandatory Transformation Rule",
      "Correct Board Example"
    ],
    "tableRows": [
      [
        "Subject-Verb: Correlative",
        "Neither A nor B / Either A or B / Not only A but also B",
        "Verb agrees with the CLOSER subject (B)",
        "Neither the teacher nor the students WERE present yesterday."
      ],
      [
        "Subject-Verb: Accompaniment",
        "Subject A + as well as / along with / together with + B",
        "Verb agrees strictly with the FIRST subject (A)",
        "The captain, along with his players, IS practising on the field."
      ],
      [
        "Subject-Verb: Indefinite",
        "Each, Every, Everyone, Someone, Nobody, One of the + plural noun",
        "Always takes a SINGULAR verb",
        "Each of the candidates HAS submitted the form."
      ],
      [
        "Reported Speech: Statements",
        "Said to → told + object; Said → said that (backshift tense)",
        "Present continuous → Past continuous; Will → Would",
        "Riya said, 'I am revising.' → Riya said that she was revising."
      ],
      [
        "Reported Speech: Questions",
        "Yes/No question → asked + if/whether; Wh-question → asked + wh-word",
        "Invert question order (aux + subj) to statement order (subj + verb)",
        "He asked me, 'Where do you live?' → He asked me where I lived."
      ]
    ],
    "keyPoints": [
      {
        "title": "Reported Speech Tense Backshift & Time/Place Shifts",
        "detail": "When the reporting verb is in the past tense (said, told, asked), shift Simple Present → Simple Past, Present Continuous → Past Continuous, Present Perfect → Past Perfect, Simple Past → Past Perfect, can → could, may → might, and must → had to. Shift nearness words to distance words: now → then, today → that day, yesterday → the previous day, tomorrow → the next day / the following day, here → there, this → that. Universal truths and habitual facts do NOT change tense."
      },
      {
        "title": "Reporting Imperatives (Commands, Requests, Advice)",
        "detail": "Replace the reporting verb with requested, ordered, advised, or forbade according to tone, remove quotation marks, and connect the imperative verb using 'to + V₁' (or 'not to + V₁' for negative commands like 'Don't waste time' → advised me not to waste time)."
      },
      {
        "title": "Modals and Determiners in Error Correction",
        "detail": "After any modal auxiliary (can, could, may, might, shall, should, will, would, must, ought to), always use the bare infinitive (base form V₁ without -s, -ed, or -ing). Distinguish 'little / a little / the little' (used with uncountable nouns like water, patience, money) from 'few / a few / the few' (used with plural countable nouns like books, friends)."
      },
      {
        "title": "Discursive vs. Case-Based Passage Strategy",
        "detail": "Read the questions before scanning the passage. For vocabulary/synonym questions, test the candidate word inside the original sentence to verify part of speech (noun, verb, adjective) and contextual tone (approving, critical, ironic, objective)."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Choose the correct verb form: 'Neither the teacher nor the students ___ present at the meeting yesterday.' (was / were / is / has been).",
        "solution": "With 'neither...nor', the verb agrees with the closer subject ('the students', plural), and 'yesterday' requires past tense. Therefore, 'were' is correct."
      },
      {
        "tag": "Board PYQ 2023",
        "marks": 3,
        "question": "Convert to reported speech: Riya said, 'I am revising for my board exam.'",
        "solution": "Shift pronoun 'I' to 'she', 'my' to 'her', and present continuous 'am revising' to past continuous 'was revising': Riya said that she was revising for her board exam."
      },
      {
        "tag": "CBSE Board Editing Task",
        "marks": 1,
        "question": "Identify the error and supply the correction: 'The bouquet of red roses were presented to the chief guest at the annual ceremony.'",
        "solution": "Error: were  |  Correction: was. Reason: The main subject of the sentence is the singular collective noun 'The bouquet' (not the object of the preposition 'roses'), so it takes the singular verb 'was'."
      }
    ],
    "examWatchOut": "When reporting a question (e.g., 'Why are you late?'), never keep the auxiliary verb before the subject after 'why/if': write 'asked why he was late', NEVER 'asked why was he late'.",
    "pdfUrl": "/revision/cheat-sheets/10/english/reading-grammar-10.pdf"
  },
  {
    "chapterSlug": "first-flight-10",
    "chapterName": "First Flight Prose and Poetry",
    "classLevel": 10,
    "subjectId": "english-10",
    "subjectName": "English",
    "subjectSlug": "english",
    "subtitle": "A Letter to God, Nelson Mandela, Dust of Snow, Fire and Ice, Poetic Devices, and Character Themes",
    "overview": "The First Flight textbook pairs narrative prose exploring unshakable faith, courage, freedom, and resilience with compact lyric and symbolic poems by Robert Frost, Leslie Norris, and Carl Sandburg that examine how small natural moments and human emotions shape our lives.",
    "formulas": [
      {
        "label": "A Letter to God (G.L. Fuentes)",
        "expr": "Big raindrops = 10-cent coins, little drops = 5-cent coins;  Hailstones = frozen pearls / field covered with salt",
        "note": "Situational irony: Lencho calls the helpful post office staff 'a bunch of crooks'."
      },
      {
        "label": "Dust of Snow (Robert Frost)",
        "expr": "Crow + Hemlock tree (dark symbols) shake snow → changes poet's sad mood & saves the day from regret ('rued')",
        "note": "Rhyme scheme: abab cdcd; Poetic devices: Enjambment, Alliteration ('saved some part'), Symbolism."
      },
      {
        "label": "Fire and Ice (Robert Frost)",
        "expr": "Fire = unchecked desire, greed, passion;   Ice = cold hatred, insensitivity, indifference",
        "note": "Both are sufficient to destroy the world; devices: Anaphora, Metaphor, Paradox."
      },
      {
        "label": "Long Walk to Freedom (Nelson Mandela)",
        "expr": "Courage = triumph over fear (not absence of fear);   Twin obligations: to family and to nation/people",
        "note": "Both the oppressor and the oppressed are robbed of their humanity."
      }
    ],
    "tableTitle": "High-Yield Prose & Poetry Chapters, Authors, Central Themes, and Poetic Devices",
    "tableHeaders": [
      "Title & Genre",
      "Author / Poet",
      "Central Theme & Core Metaphor",
      "Key Literary / Poetic Devices"
    ],
    "tableRows": [
      [
        "A Letter to God (Prose)",
        "G.L. Fuentes",
        "Unquestioning faith in God vs. situational irony of human distrust",
        "Metaphor (raindrops as 'new coins'), Situational Irony (postmaster called 'crooks')"
      ],
      [
        "Dust of Snow (Poem)",
        "Robert Frost",
        "Nature's healing power to transform a gloomy mood and save a day from regret",
        "Symbolism (crow & hemlock tree), Enjambment, Alliteration ('saved some part'), Rhyme abab cdcd"
      ],
      [
        "Fire and Ice (Poem)",
        "Robert Frost",
        "Destructive power of unchecked human desire (Fire) and cold hatred (Ice)",
        "Metaphor/Symbolism, Anaphora ('Some say'), Alliteration ('favour fire'), Paradox"
      ],
      [
        "Long Walk to Freedom (Prose)",
        "Nelson Mandela",
        "Courage as triumph over fear; twin obligations; oppressor and oppressed both robbed of humanity",
        "Antithesis, Metaphor ('rainbow gathering', 'twilight existence')"
      ],
      [
        "A Tiger in the Zoo (Poem)",
        "Leslie Norris",
        "Captivity vs. natural freedom; suppressed rage ('quiet rage') on velvet pads",
        "Oxymoron ('quiet rage'), Personification ('he'), Onomatopoeia ('snarling'), Contrast"
      ]
    ],
    "keyPoints": [
      {
        "title": " Metaphor and Situational Irony in 'A Letter to God'",
        "detail": "Lencho, a hardworking farmer, welcomes the rain on his ripe cornfield by comparing the big drops to ten-cent pieces and the little ones to five-cent coins ('new coins') because a good harvest promises prosperity. When a sudden hailstorm destroys his crop, leaving the field white 'as if covered with salt', his unshakable faith prompts him to write to God asking for 100 pesos. The sympathetic postmaster collects 70 pesos from his employees and his own salary, creating sharp situational irony at the end when Lencho calls the post office employees 'a bunch of crooks', suspecting them of stealing the remaining 30 pesos."
      },
      {
        "title": "Subverting Dark Symbols in 'Dust of Snow'",
        "detail": "In 'Dust of Snow', Robert Frost deliberately chooses two conventional symbols of gloom, bad omen, and toxicity—a black crow and a poisonous hemlock tree (rather than a melodious nightingale or majestic oak)—to shake fine particles of snow onto the speaker. This tiny, unexpected contact with nature instantly lifts the poet's depressive mood and saves the rest of his day from being wasted in rue (regret)."
      },
      {
        "title": "Desire vs. Hatred in 'Fire and Ice'",
        "detail": "Frost equates 'Fire' with burning, unbridled passion, greed, avarice, and lust for power, while 'Ice' symbolizes cold insensitivity, intolerance, indifference, and hatred. While the speaker initially sides with those who favour fire, he concludes that if the world had to perish twice, cold ice (hatred) is equally great and 'would suffice' for total destruction."
      },
      {
        "title": "Structuring 3-Mark and 6-Mark Literature Answers",
        "detail": "Always open a literature answer by naming the chapter/poem and author/poet, integrate 1–2 exact textual phrases (such as 'new coins', 'bunch of crooks', 'saved some part of a day I had rued', or 'quiet rage'), and connect the character's action to the universal moral or psychological insight."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "In 'A Letter to God', what did Lencho compare the large raindrops to, and why?",
        "solution": "Lencho compared the large raindrops to new coins—specifically, the big drops to ten-cent pieces and the little ones to five-cent pieces—because his ripe corn crop needed a downpour to yield a rich harvest that would bring him money."
      },
      {
        "tag": "Board PYQ 2023",
        "marks": 3,
        "question": "In Robert Frost's poem 'Dust of Snow', how does the dust of snow affect the poet?",
        "solution": "When a crow shakes down the dust of snow from a hemlock tree onto the poet, the sudden, cool touch of nature changes his sad, sorrowful mood into joy and saves the remaining part of his day from being wasted in regret ('rued')."
      },
      {
        "tag": "CBSE Board 3-Mark Literature Question",
        "marks": 3,
        "question": "Why was Lencho angry when he counted the money in the envelope? What does this reveal about his character?",
        "solution": "Lencho had requested 100 pesos from God, but found only 70 pesos inside the envelope. Certain that God could neither make a mistake nor deny his request, he grew angry and assumed the post office employees had stolen the remaining 30 pesos. This highlights the situational irony between his innocent, unquestioning faith in God and his naive distrust of fellow human beings."
      }
    ],
    "examWatchOut": "In 'Dust of Snow', the entire two-stanza poem (8 lines) is a single continuous sentence without any internal punctuation until the final full stop—this poetic device is called Enjambment.",
    "pdfUrl": "/revision/cheat-sheets/10/english/first-flight-10.pdf"
  },
  {
    "chapterSlug": "relations-functions",
    "chapterName": "Relations and Functions",
    "classLevel": 12,
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "subtitle": "Reflexive, Symmetric, and Transitive Relations, Equivalence Classes, and Bijective Functions",
    "overview": "A relation R on a non-empty set A is a subset of the Cartesian product A × A. When a relation satisfies reflexivity, symmetry, and transitivity simultaneously, it is an Equivalence Relation and partitions A into mutually exclusive equivalence classes. A function f : X → Y is invertible if and only if it is both one-one (injective) and onto (surjective).",
    "formulas": [
      {
        "label": "Reflexive, Symmetric & Transitive (Equivalence)",
        "expr": "Reflexive: (a,a)∈R ∀a∈A;   Symmetric: (a,b)∈R ⇒ (b,a)∈R;   Transitive: (a,b)∈R & (b,c)∈R ⇒ (a,c)∈R",
        "note": "A relation satisfying all three is an Equivalence Relation."
      },
      {
        "label": "Equivalence Class of an Element a",
        "expr": "[a] = { x ∈ A : (x, a) ∈ R }",
        "note": "Equivalence classes are either identical or disjoint and partition set A."
      },
      {
        "label": "One-One (Injective) Function",
        "expr": "f : X → Y is one-one iff  f(x₁) = f(x₂) ⇒ x₁ = x₂  for all x₁, x₂ ∈ X",
        "note": "Horizontal line test: every horizontal line hits the graph at most once."
      },
      {
        "label": "Onto (Surjective) & Bijective Function",
        "expr": "f : X → Y is onto iff  ∀y ∈ Y, ∃x ∈ X such that f(x) = y   (Range = Codomain)",
        "note": "Bijective = One-One + Onto. Counting on |A|=n: n! bijections."
      },
      {
        "label": "Counting Relations & Functions (|A|=n)",
        "expr": "Total relations = 2^(n²);   Reflexive = 2^(n²−n);   Symmetric = 2^(n(n+1)/2)",
        "note": "One-one functions from |A|=n to |B|=m (m ≥ n): m! / (m − n)!."
      }
    ],
    "tableTitle": "Formal Definitions, Quantifier Conditions, and Counting Formulas on Finite Sets",
    "tableHeaders": [
      "Concept / Classification",
      "Formal Mathematical Condition",
      "Verification Method in Board Proofs",
      "Counting Formula (|A| = n, |B| = m)"
    ],
    "tableRows": [
      [
        "Reflexive Relation",
        "(a, a) ∈ R for EVERY a ∈ A",
        "Substitute y = x in the relation rule and verify for all x ∈ A",
        "2^(n² − n) reflexive relations on A"
      ],
      [
        "Symmetric Relation",
        "(a, b) ∈ R ⇒ (b, a) ∈ R for all a, b ∈ A",
        "Interchange x and y in the condition and check equivalence",
        "2^(n(n+1)/2) symmetric relations on A"
      ],
      [
        "Transitive Relation",
        "(a, b) ∈ R and (b, c) ∈ R ⇒ (a, c) ∈ R",
        "Eliminate b between the two conditions to prove (a, c) ∈ R",
        "Equivalence = Reflexive + Symmetric + Transitive"
      ],
      [
        "One-One (Injective)",
        "f(x₁) = f(x₂) ⇒ x₁ = x₂ for all x₁, x₂ ∈ X",
        "Equate f(x₁) = f(x₂) or check strict monotonicity (f'(x) > 0 or < 0)",
        "m! / (m − n)! if m ≥ n, else 0"
      ],
      [
        "Onto (Surjective)",
        "For every y ∈ Y, there exists x ∈ X such that f(x) = y",
        "Solve y = f(x) for x in terms of y and verify x ∈ Domain(X) for all y ∈ Codomain(Y)",
        "Bijective (One-One & Onto): n! when m = n"
      ]
    ],
    "keyPoints": [
      {
        "title": "Standard Structure of a 5-Mark Equivalence Proof",
        "detail": "Always write three clearly labelled paragraphs: (1) Reflexive: Let a ∈ A be arbitrary and show (a, a) ∈ R; (2) Symmetric: Let (a, b) ∈ R and deduce (b, a) ∈ R; (3) Transitive: Let (a, b) ∈ R and (b, c) ∈ R and deduce (a, c) ∈ R. Conclude: 'Since R is reflexive, symmetric, and transitive, R is an equivalence relation.'"
      },
      {
        "title": "Vacuous Truth in Transitivity and Symmetry",
        "detail": "A relation R is transitive unless there exist elements a, b, c such that (a, b) ∈ R and (b, c) ∈ R while (a, c) ∉ R. If no chaining pair (a, b) and (b, c) exists at all (for example, R = {(1, 2)} on A = {1, 2, 3}), then R is vacuously transitive! However, to disprove reflexivity, symmetry, or transitivity, always exhibit one concrete numerical counterexample (e.g., for R = {(a, b) : a ≤ b²} on R, choose a = 1/3, b = 1/2)."
      },
      {
        "title": "Finding Equivalence Classes [a]",
        "detail": "For an equivalence relation R on A, the equivalence class of an element a ∈ A is the set of all elements related to a: [a] = {x ∈ A : (x, a) ∈ R}. Two equivalence classes are either identical or completely disjoint, and their union is the entire set A."
      },
      {
        "title": "Role of Domain and Codomain in Injectivity and Surjectivity",
        "detail": "A function f : X → Y is onto if and only if Range(f) = Codomain(Y). Pay close attention to whether the domain/codomain is N (natural numbers), Z (integers), or R (real numbers): for example, f(x) = x² is one-one on N → N (since x₁² = x₂² ⇒ x₁ = x₂ for positive integers), but NOT one-one on Z → Z or R → R (since f(−2) = f(2) = 4), and NOT onto on N → N (since 2 has no natural square root)."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Show that the relation R on Z defined by R = {(a, b) : |a − b| is a multiple of 4} is an equivalence relation.",
        "solution": "(1) Reflexive: For any a ∈ Z, |a − a| = 0 = 4 × 0, which is a multiple of 4, so (a, a) ∈ R. (2) Symmetric: If (a, b) ∈ R, |a − b| = 4k, so |b − a| = |−(a − b)| = 4k, hence (b, a) ∈ R. (3) Transitive: If |a − b| = 4k and |b − c| = 4m, then a − c = (a − b) + (b − c) = ±4k ± 4m = 4(±k ± m), so |a − c| is a multiple of 4 and (a, c) ∈ R. Thus R is an equivalence relation."
      },
      {
        "tag": "Bijectivity Check",
        "marks": 3,
        "question": "Show that f : R − {3} → R − {1} defined by f(x) = (x − 2)/(x − 3) is bijective.",
        "solution": "For one-one, f(x₁) = f(x₂) ⇒ (x₁ − 2)/(x₁ − 3) = (x₂ − 2)/(x₂ − 3) ⇒ x₁x₂ − 3x₁ − 2x₂ + 6 = x₁x₂ − 2x₁ − 3x₂ + 6 ⇒ x₁ = x₂. For onto, let y = (x − 2)/(x − 3) ⇒ xy − 3y = x − 2 ⇒ x = (3y − 2)/(y − 1), which belongs to R − {3} for every y ∈ R − {1}. Hence f is bijective."
      },
      {
        "tag": "CBSE Board 5-Mark PYQ",
        "marks": 5,
        "question": "Let A = {1, 2, 3, ..., 9} and R be the relation in A × A defined by (a, b) R (c, d) if a + d = b + c. Prove that R is an equivalence relation and find the equivalence class [(2, 5)].",
        "solution": "(1) Reflexive: a + b = b + a ⇒ (a, b) R (a, b). (2) Symmetric: (a, b) R (c, d) ⇒ a + d = b + c ⇒ c + b = d + a ⇒ (c, d) R (a, b). (3) Transitive: a + d = b + c and c + f = d + e ⇒ adding gives a + f = b + e ⇒ (a, b) R (e, f). Equivalence class [(2, 5)] = {(x, y) ∈ A×A : x + 5 = y + 2, i.e., y − x = 3} = {(1, 4), (2, 5), (3, 6), (4, 7), (5, 8), (6, 9)}."
      }
    ],
    "examWatchOut": "Never prove reflexivity, symmetry, or transitivity using a single number like a = 2; proofs of truth must use general variables a, b, c ∈ A, whereas disproofs must give a specific numerical counterexample.",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/relations-functions.pdf"
  },
  {
    "chapterSlug": "matrices-determinants",
    "chapterName": "Matrices and Determinants",
    "classLevel": 12,
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "subtitle": "Symmetric & Skew-Symmetric Decomposition, Determinant Scaling Laws, Adjoint Properties, and Matrix System Solver",
    "overview": "Matrices organize linear data and transformations into rectangular arrays, while the determinant |A| associates a unique scalar with every square matrix A that governs invertibility (|A| ≠ 0), area/volume scaling, and the existence and uniqueness of solutions to systems of linear equations AX = B.",
    "formulas": [
      {
        "label": "Symmetric & Skew-Symmetric Decomposition",
        "expr": "A = ½(A + Aᵀ) [Symmetric]  +  ½(A − Aᵀ) [Skew-Symmetric]",
        "note": "Symmetric: Aᵀ = A; Skew-symmetric: Aᵀ = −A (all diagonal entries aᵢᵢ = 0)."
      },
      {
        "label": "Scalar Multiplication of a Determinant",
        "expr": "|kA| = kⁿ |A|   (where A is a square matrix of order n × n)",
        "note": "For a 3×3 matrix (n = 3), |2A| = 2³|A| = 8|A|."
      },
      {
        "label": "Adjoint & Determinant Identities",
        "expr": "A · (adj A) = (adj A) · A = |A| · Iₙ;     |adj A| = |A|^(n − 1);     |adj(adj A)| = |A|^((n−1)²)",
        "note": "For n = 3, |adj A| = |A|²."
      },
      {
        "label": "Matrix Inverse & Reversal Law",
        "expr": "A⁻¹ = (1 / |A|) · adj A   (exists iff |A| ≠ 0, non-singular);     (AB)⁻¹ = B⁻¹ A⁻¹",
        "note": "|A⁻¹| = 1 / |A| and |AB| = |A| · |B|."
      },
      {
        "label": "Area of Triangle & Matrix System AX = B",
        "expr": "Area = ½ | x₁(y₂−y₃) + x₂(y₃−y₁) + x₃(y₁−y₂) |;     Unique Solution: X = A⁻¹B = (1/|A|)(adj A)B",
        "note": "Collinear points give Area = 0. If |A|=0 and (adj A)B ≠ O, system is inconsistent."
      }
    ],
    "tableTitle": "High-Frequency Determinant, Adjoint, and Inverse Identities for Order n × n Matrices",
    "tableHeaders": [
      "Property Name",
      "Exact Identity (for A, B of order n × n)",
      "Order n = 3 Special Case",
      "Board Question Application"
    ],
    "tableRows": [
      [
        "Scalar Multiplication",
        "|kA| = kⁿ |A|",
        "|kA| = k³ |A| = 8|A| (for k = 2)",
        "Direct 1-mark or 2-mark MCQ calculation"
      ],
      [
        "Adjoint Relation",
        "A · (adj A) = (adj A) · A = |A| · Iₙ",
        "A · (adj A) = |A| · I₃",
        "Finding |A| directly from A(adj A) diagonal matrix"
      ],
      [
        "Determinant of Adjoint",
        "|adj A| = |A|^(n − 1)",
        "|adj A| = |A|² (for n = 3)",
        "Computing |adj A| without finding cofactors"
      ],
      [
        "Matrix Inverse",
        "A⁻¹ = (1 / |A|) · adj A  (iff |A| ≠ 0)",
        "|A⁻¹| = 1 / |A|,  (AB)⁻¹ = B⁻¹A⁻¹",
        "Non-singular matrix invertibility & reversal law"
      ],
      [
        "Symmetric Decomposition",
        "A = ½(A + Aᵀ) + ½(A − Aᵀ)",
        "½(A + Aᵀ) symmetric; ½(A − Aᵀ) skew-symmetric",
        "Expressing any square matrix as sum of sym + skew-sym"
      ]
    ],
    "keyPoints": [
      {
        "title": "Symmetric vs. Skew-Symmetric Matrices",
        "detail": "A square matrix A is symmetric if Aᵀ = A (so aᵢⱼ = aⱼᵢ) and skew-symmetric if Aᵀ = −A (so aᵢⱼ = −aⱼᵢ). Setting i = j in aᵢⱼ = −aⱼᵢ gives 2aᵢᵢ = 0 ⇒ aᵢᵢ = 0, meaning all main diagonal elements of a skew-symmetric matrix MUST be zero. Every square matrix A can be uniquely decomposed as P + Q where P = ½(A + Aᵀ) is symmetric and Q = ½(A − Aᵀ) is skew-symmetric."
      },
      {
        "title": "Scalar Factoring from a Matrix vs. a Determinant",
        "detail": "Multiplying a matrix A by scalar k multiplies every single entry by k. Multiplying a determinant by k multiplies only ONE row or ONE column by k. Therefore, factoring k out of all n rows of an n × n matrix determinant pulls out kⁿ: |kA| = kⁿ|A|."
      },
      {
        "title": "Minors, Cofactors, and Alien Cofactor Zero Sum",
        "detail": "The cofactor of entry aᵢⱼ is Aᵢⱼ = (−1)^(i+j) Mᵢⱼ, where Mᵢⱼ is the minor obtained by deleting row i and column j. The sum of products of elements of any row (or column) with their own cofactors equals |A| (e.g., a₁₁A₁₁ + a₁₂A₁₂ + a₁₃A₁₃ = |A|), whereas the sum of products of elements of any row with the cofactors of ANOTHER row is identically zero (e.g., a₁₁A₂₁ + a₁₂A₂₂ + a₁₃A₂₃ = 0)."
      },
      {
        "title": "Solving Linear Systems AX = B Using Matrix Inverse",
        "detail": "Write the 3×3 system in matrix form AX = B. Compute |A|: (1) If |A| ≠ 0, A is non-singular and the system has a unique solution X = A⁻¹B = (1/|A|)(adj A)B; (2) If |A| = 0 and (adj A)B ≠ O, the system is inconsistent (no solution); (3) If |A| = 0 and (adj A)B = O, the system may be consistent (infinitely many solutions) or inconsistent."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "If A is a 3×3 matrix such that |A| = 5, find the value of |2A| and |adj A|.",
        "solution": "For an n × n matrix A, |kA| = kⁿ|A| and |adj A| = |A|^(n−1). Since n = 3, k = 2, and |A| = 5, we get |2A| = 2³ × 5 = 8 × 5 = 40, and |adj A| = 5^(3−1) = 5² = 25."
      },
      {
        "tag": "2×2 Adjoint Shortcut",
        "marks": 3,
        "question": "Find the inverse of A = [[2, 3], [1, 4]].",
        "solution": "First compute |A| = (2)(4) − (3)(1) = 8 − 3 = 5 ≠ 0, so A is invertible. For a 2×2 matrix, form adj A by swapping the main diagonal entries and negating the off-diagonal entries: adj A = [[4, −3], [−1, 2]]. Thus A⁻¹ = (1/5)[[4, −3], [−1, 2]]."
      },
      {
        "tag": "CBSE Board 5-Mark Matrix System",
        "marks": 5,
        "question": "Solve the system of linear equations using matrix method: 2x + 3y + 3z = 5, x − 2y + z = −4, 3x − y − 2z = 3.",
        "solution": "Write as AX = B. First compute |A| = 2(4 + 1) − 3(−2 − 3) + 3(−1 + 6) = 10 + 15 + 15 = 40 ≠ 0, so A⁻¹ exists. Computing the cofactor matrix and transposing gives adj A = [[5, 3, 9], [5, −13, 1], [5, 11, −7]]. Then X = (1/40)(adj A)B = (1/40)[[40], [80], [−40]], yielding x = 1, y = 2, z = −1."
      }
    ],
    "examWatchOut": "When forming adj A for a 3×3 matrix, always remember to take the TRANSPOSE of the cofactor matrix: adj A = [Aᵢⱼ]ᵀ. Forgetting to transpose the cofactor matrix is the #1 cause of lost marks in 5-mark system problems.",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/matrices-determinants.pdf"
  },
  {
    "chapterSlug": "calculus-continuity",
    "chapterName": "Continuity and Differentiability",
    "classLevel": 12,
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "subtitle": "Left/Right Limits, Differentiability vs. Continuity, Chain Rule, Implicit, Logarithmic, and Parametric Derivatives",
    "overview": "A real-valued function f(x) is continuous at x = c if its graph has no break at c—meaning the left-hand limit, right-hand limit, and function value all exist and coincide. Differentiability requires a unique non-vertical tangent at x = c (no sharp corner or cusp), making differentiability a strictly stronger condition than continuity.",
    "formulas": [
      {
        "label": "Continuity & Differentiability at x = c",
        "expr": "Continuous: lim(x→c⁻) f(x) = lim(x→c⁺) f(x) = f(c);     Differentiable: LHD = RHD = finite",
        "note": "Every differentiable function is continuous, but continuous ≠> differentiable (e.g., |x| at x=0)."
      },
      {
        "label": "Chain Rule, Product Rule & Quotient Rule",
        "expr": "d/dx[f(g(x))] = f'(g(x))·g'(x);   (uv)' = u'v + uv';   (u/v)' = (u'v − uv') / v²",
        "note": "Fundamental differentiation toolkit."
      },
      {
        "label": "Inverse Trigonometric Derivatives",
        "expr": "d/dx(sin⁻¹x) = 1/√(1−x²);   d/dx(cos⁻¹x) = −1/√(1−x²);   d/dx(tan⁻¹x) = 1/(1+x²)",
        "note": "d/dx(sec⁻¹x) = 1/(|x|√(x²−1)); d/dx(cot⁻¹x) = −1/(1+x²)."
      },
      {
        "label": "Logarithmic Differentiation (y = u^v)",
        "expr": "ln y = v · ln u  ⇒  (1/y)(dy/dx) = v · (u'/u) + v' · ln u",
        "note": "For a sum u^v + w^z = c, differentiate each term separately (never take ln across +)."
      },
      {
        "label": "Parametric First & Second Derivatives",
        "expr": "dy/dx = (dy/dt) / (dx/dt);     d²y/dx² = [ d/dt(dy/dx) ] / (dx/dt)",
        "note": "Always divide d/dt(dy/dx) by dx/dt to get the second derivative."
      }
    ],
    "tableTitle": "Core Differentiation Rules and Standard Derivative Formulas for Class 12 Calculus",
    "tableHeaders": [
      "Function / Rule Type",
      "Function y = f(x)",
      "Derivative dy/dx = f'(x)",
      "Key Domain / Chain Rule Note"
    ],
    "tableRows": [
      [
        "Continuity at x = c",
        "lim(x→c⁻) f(x) = lim(x→c⁺) f(x) = f(c)",
        "LHD = RHD = f'(c) for differentiability",
        "Differentiable ⇒ Continuous (converse FALSE)"
      ],
      [
        "Chain & Implicit Rule",
        "y = f(g(x));  F(x, y) = 0",
        "dy/dx = f'(g(x))·g'(x);  d/dx(yⁿ) = n·yⁿ⁻¹(dy/dx)",
        "Differentiate outer function first, then multiply by inner derivative"
      ],
      [
        "Inverse Trigonometric",
        "sin⁻¹x,  cos⁻¹x,  tan⁻¹x",
        "1/√(1 − x²),  −1/√(1 − x²),  1/(1 + x²)",
        "sec⁻¹x → 1/(|x|√(x² − 1)); cot⁻¹x → −1/(1 + x²)"
      ],
      [
        "Exponential & Log",
        "eˣ,  aˣ,  ln|x|,  logₐx",
        "eˣ,  aˣ ln a,  1/x,  1/(x ln a)",
        "For [u(x)]^[v(x)], take ln on both sides before differentiating"
      ],
      [
        "Parametric & 2nd Order",
        "x = f(t), y = g(t)",
        "dy/dx = (dy/dt)/(dx/dt);  d²y/dx² = [d/dt(dy/dx)] / (dx/dt)",
        "Do NOT write d²y/dx² = (d²y/dt²)/(d²x/dt²)!"
      ]
    ],
    "keyPoints": [
      {
        "title": "Relationship Between Differentiability and Continuity",
        "detail": "Every differentiable function is necessarily continuous because lim(x→c)[f(x) − f(c)] = lim(x→c)[(f(x) − f(c))/(x − c) · (x − c)] = f'(c) × 0 = 0 ⇒ lim(x→c) f(x) = f(c). However, a continuous function need NOT be differentiable: the classic counterexample is f(x) = |x| at x = 0, which is continuous at x = 0 (LHL = RHL = f(0) = 0) but has a sharp corner with LHD = −1 ≠ RHD = +1."
      },
      {
        "title": "Logarithmic Differentiation for Variable Exponents",
        "detail": "Whenever both the base and exponent contain the variable x (such as y = x^x, y = (sin x)^(cos x), or a sum u^v + p^q = 1), the standard power rule n·x^(n−1) and exponential rule a^x ln a DO NOT apply. For a single term y = u^v, take natural logarithms on both sides (ln y = v ln u) and differentiate using the product rule: (1/y)(dy/dx) = v·(u'/u) + v'·ln u. For a sum u + w = c where u = f(x)^g(x) and w = h(x)^k(x), differentiate u and w separately as du/dx + dw/dx = 0—never take log across a plus sign because ln(u + w) ≠ ln u + ln w!"
      },
      {
        "title": "Inverse Trigonometric Substitutions Before Differentiating",
        "detail": "Simplify expressions inside inverse trigonometric functions using standard substitutions before differentiating: for √(1 − x²), put x = sin θ or cos θ; for √(1 + x²) or (1 − x²)/(1 + x²), put x = tan θ; for 3x − 4x³, put x = sin θ (giving sin 3θ); for 2x/(1 + x²), put x = tan θ (giving sin 2θ)."
      },
      {
        "title": "Second-Order Parametric Derivative Trap",
        "detail": "When x = f(t) and y = g(t), first compute dy/dx = (dy/dt)/(dx/dt) = h(t). To find d²y/dx², apply the chain rule with respect to x: d²y/dx² = d/dx[h(t)] = (dh/dt) · (dt/dx) = [d/dt(dy/dx)] / (dx/dt)."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Find the derivative of sin(x²) with respect to x.",
        "solution": "Let u = x², so y = sin u. By the chain rule, dy/dx = (dy/du)(du/dx) = cos(x²) · d/dx(x²) = 2x cos(x²)."
      },
      {
        "tag": "Continuity Parameter k",
        "marks": 3,
        "question": "Find k if f(x) = (k cos x)/(π − 2x) for x ≠ π/2 and f(π/2) = 3 is continuous at x = π/2.",
        "solution": "Put π/2 − x = h, so π − 2x = 2h and as x → π/2, h → 0. Then lim(x→π/2) f(x) = lim(h→0) [k cos(π/2 − h)]/(2h) = (k/2) lim(h→0) (sin h / h) = (k/2)(1) = k/2. Equating to f(π/2) = 3 gives k/2 = 3 ⇒ k = 6."
      },
      {
        "tag": "CBSE Board 3-Mark Proof",
        "marks": 3,
        "question": "If y = (tan⁻¹x)², show that (x² + 1)² y₂ + 2x(x² + 1) y₁ = 2.",
        "solution": "Differentiating y = (tan⁻¹x)² with respect to x gives y₁ = 2(tan⁻¹x) · [1/(1 + x²)]. Cross-multiplying by (1 + x²) BEFORE differentiating again avoids the quotient rule: (1 + x²) y₁ = 2 tan⁻¹x. Differentiating both sides w.r.t. x using product rule gives (1 + x²) y₂ + 2x y₁ = 2/(1 + x²). Multiplying throughout by (1 + x²) yields (x² + 1)² y₂ + 2x(x² + 1) y₁ = 2."
      }
    ],
    "examWatchOut": "Never apply ln(A + B) = ln A + ln B when differentiating x^(sin x) + (sin x)^(cos x); always set y = u + v so dy/dx = du/dx + dv/dx and apply logarithms to u and v individually.",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/calculus-continuity.pdf"
  },
  {
    "chapterSlug": "integrals",
    "chapterName": "Integrals",
    "classLevel": 12,
    "subjectId": "maths-12",
    "subjectName": "Mathematics",
    "subjectSlug": "mathematics",
    "subtitle": "Indefinite Antiderivatives, Substitution, Partial Fractions, Integration by Parts (ILATE), and Definite Integral King's Rule",
    "overview": "Integration is the inverse operation of differentiation (finding the family of antiderivatives F(x) + C) and the limit of a Riemann sum that computes exact signed area under a curve via the Fundamental Theorem of Calculus: ∫ₐᵇ f(x) dx = F(b) − F(a).",
    "formulas": [
      {
        "label": "Standard Rational Integrals",
        "expr": "∫ dx/(x²+a²) = (1/a)tan⁻¹(x/a) + C;   ∫ dx/(x²−a²) = (1/2a)ln|(x−a)/(x+a)| + C;   ∫ dx/(a²−x²) = (1/2a)ln|(a+x)/(a−x)| + C",
        "note": "Complete the square first for quadratic denominators ax² + bx + c."
      },
      {
        "label": "Standard Radical Integrals",
        "expr": "∫ dx/√(a²−x²) = sin⁻¹(x/a) + C;     ∫ dx/√(x² ± a²) = ln| x + √(x² ± a²) | + C",
        "note": "∫ √(a²−x²) dx = (x/2)√(a²−x²) + (a²/2)sin⁻¹(x/a) + C."
      },
      {
        "label": "Integration by Parts (ILATE Rule)",
        "expr": "∫ u · v dx = u ∫ v dx − ∫ [ (du/dx) ∫ v dx ] dx",
        "note": "Choose u by ILATE priority: Inverse, Logarithmic, Algebraic, Trigonometric, Exponential."
      },
      {
        "label": "Classic Exponential Cancellation",
        "expr": "∫ eˣ [ f(x) + f'(x) ] dx = eˣ f(x) + C",
        "note": "Look for eˣ multiplied by a function plus its exact derivative."
      },
      {
        "label": "Definite Integral King's Property & Symmetry",
        "expr": "∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b − x) dx;     ∫₋ₐᵃ f(x) dx = 0 (if f is odd)  or  2∫₀ᵃ f(x) dx (if f is even)",
        "note": "Fundamental Theorem: ∫ₐᵇ f(x) dx = F(b) − F(a)."
      }
    ],
    "tableTitle": "Special Standard Integrals, Integration by Parts (ILATE), and Definite Integral Properties",
    "tableHeaders": [
      "Integral Category",
      "Standard Formula / Identity",
      "Key Condition / Rule",
      "Typical Board Pattern"
    ],
    "tableRows": [
      [
        "Special Rational Forms",
        "∫ dx/(x² + a²) = (1/a) tan⁻¹(x/a) + C;  ∫ dx/(x² − a²) = (1/2a) ln|(x − a)/(x + a)| + C",
        "Complete the square first for ax² + bx + c",
        "1-mark and 3-mark rational integrals"
      ],
      [
        "Radical Denominators",
        "∫ dx/√(a² − x²) = sin⁻¹(x/a) + C;  ∫ dx/√(x² ± a²) = ln|x + √(x² ± a²)| + C",
        "Bring coefficient of x² to 1 outside radical",
        "Direct substitution or completing square"
      ],
      [
        "Integration by Parts",
        "∫ u · v dx = u ∫ v dx − ∫ [ (du/dx) ∫ v dx ] dx",
        "Choose first function u by ILATE: Inverse, Log, Algebraic, Trig, Exp",
        "∫ x sin x dx, ∫ ln x dx (take v = 1)"
      ],
      [
        "Classic eˣ Cancellation",
        "∫ eˣ [ f(x) + f'(x) ] dx = eˣ f(x) + C",
        "Split numerator to expose f(x) + f'(x)",
        "∫ eˣ(tan x + sec²x) dx, ∫ eˣ((x−1)/(x+1)³) dx"
      ],
      [
        "King's Property (P₄)",
        "∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b − x) dx;  (Special case: ∫₀ᵃ f(x) dx = ∫₀ᵃ f(a − x) dx)",
        "Add I + I = 2I when denominator stays invariant",
        "∫₀^(π/2) √sin x / (√sin x + √cos x) dx = π/4"
      ]
    ],
    "keyPoints": [
      {
        "title": "Choosing u in Integration by Parts (ILATE Rule)",
        "detail": "In ∫ u · v dx = u ∫ v dx − ∫ [u' ∫ v dx] dx, choose u as the function that appears first in the acronym ILATE: I = Inverse trigonometric (sin⁻¹x, tan⁻¹x), L = Logarithmic (ln x), A = Algebraic (x, x²), T = Trigonometric (sin x, cos x), E = Exponential (eˣ). When integrating ∫ ln x dx or ∫ tan⁻¹x dx alone, write the integrand as (ln x) · 1 and take 1 as the second function v."
      },
      {
        "title": "Partial Fractions for Proper Rational Functions P(x)/Q(x)",
        "detail": "Ensure deg(P) < deg(Q) (divide first if improper). Then decompose: (1) Distinct linear factors: 1/[(x − a)(x − b)] = A/(x − a) + B/(x − b); (2) Repeated linear factors: 1/[(x − a)²(x − b)] = A/(x − a) + B/(x − a)² + C/(x − b); (3) Irreducible quadratic factor: 1/[(x − a)(x² + bx + c)] = A/(x − a) + (Bx + C)/(x² + bx + c)."
      },
      {
        "title": "Definite Integral Symmetry on [−a, a] and [0, 2a]",
        "detail": "For symmetric intervals ∫₋ₐᵃ f(x) dx: (1) If f(−x) = −f(x) (odd function, e.g., x³ cos x, sin⁵x, tan x), then ∫₋ₐᵃ f(x) dx = 0 immediately; (2) If f(−x) = +f(x) (even function, e.g., x² cos x, |x|), then ∫₋ₐᵃ f(x) dx = 2 ∫₀ᵃ f(x) dx. Remember to update the limits of integration whenever you perform a u-substitution in a definite integral!"
      },
      {
        "title": "King's Property Add-and-Halve Technique",
        "detail": "When evaluating I = ∫ₐᵇ g(x)/[g(x) + g(a + b − x)] dx, applying King's Rule x → a + b − x gives I = ∫ₐᵇ g(a + b − x)/[g(a + b − x) + g(x)] dx. Adding the two expressions yields 2I = ∫ₐᵇ 1 dx = b − a, so I = (b − a)/2 instantly."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Evaluate the definite integral ∫₀³ 2x dx.",
        "solution": "An antiderivative of 2x is F(x) = x². By the Fundamental Theorem of Calculus, ∫₀³ 2x dx = [x²]₀³ = 3² − 0² = 9."
      },
      {
        "tag": "Board Question on Integration by Parts",
        "marks": 3,
        "question": "Find ∫ x eˣ dx and Identify which function is taken as u in ∫ x ln x dx.",
        "solution": "In ∫ x eˣ dx, by ILATE, Algebraic (x) comes before Exponential (eˣ), so u = x and v = eˣ: ∫ x eˣ dx = x eˣ − ∫ 1 · eˣ dx = x eˣ − eˣ + C = eˣ(x − 1) + C. In ∫ x ln x dx, Logarithmic (ln x) precedes Algebraic (x), so u = ln x and v = x."
      },
      {
        "tag": "CBSE Board Classic King's Rule PYQ",
        "marks": 3,
        "question": "Evaluate the definite integral: I = ∫₀^(π/2) [ √sin x / (√sin x + √cos x) ] dx.",
        "solution": "Let I = ∫₀^(π/2) √sin x / (√sin x + √cos x) dx ...(1). Applying King's Property ∫₀ᵃ f(x) dx = ∫₀ᵃ f(a − x) dx with sin(π/2 − x) = cos x and cos(π/2 − x) = sin x gives I = ∫₀^(π/2) √cos x / (√cos x + √sin x) dx ...(2). Adding (1) and (2) gives 2I = ∫₀^(π/2) 1 dx = [x]₀^(π/2) = π/2 ⇒ I = π/4."
      }
    ],
    "examWatchOut": "Always include the constant of integration '+ C' on every indefinite integral, and never write '+ C' on a definite integral.",
    "pdfUrl": "/revision/cheat-sheets/12/mathematics/integrals.pdf"
  },
  {
    "chapterSlug": "electrostatics",
    "chapterName": "Electric Charges and Fields",
    "classLevel": 12,
    "subjectId": "physics-12",
    "subjectName": "Physics",
    "subjectSlug": "physics",
    "subtitle": "Coulomb's Law, Electric Field Lines, Electric Dipole Torque & Field, Electric Flux, and Gauss's Law Applications",
    "overview": "Electrostatics governs stationary electric charges, which are conserved and quantized in integral multiples of the elementary charge (q = ±ne, where e = 1.6 × 10⁻¹⁹ C). Coulomb's inverse-square law and Gauss's flux theorem provide complementary methods for finding the electric field E of discrete and continuous charge distributions.",
    "formulas": [
      {
        "label": "Quantization of Charge & Coulomb's Law",
        "expr": "q = ±n·e  (e = 1.6×10⁻¹⁹ C);     F = (1 / 4πε₀) · (q₁q₂ / r²)   [1/4πε₀ = 9×10⁹ N·m²/C²]",
        "note": "In a dielectric medium of constant K, force becomes F_m = F_vac / K."
      },
      {
        "label": "Electric Dipole Moment & Axial/Equatorial Field",
        "expr": "p = q × (2a) [from −q to +q, in C·m];   E_axial = (1/4πε₀)(2p/r³);   E_eq = (1/4πε₀)(p/r³)",
        "note": "For short dipole (r ≫ a), E_axial = 2 E_eq (opposite directions)."
      },
      {
        "label": "Dipole Torque & Potential Energy in Uniform E",
        "expr": "τ = p × E  (τ = pE sin θ);     U = −p · E = −pE cos θ",
        "note": "Net translational force in uniform E is zero; stable equilibrium at θ = 0°."
      },
      {
        "label": "Gauss's Law for Electric Flux",
        "expr": "Φ_E = ∮ E · dA = q_enclosed / ε₀   [Unit: N·m²/C or V·m]",
        "note": "Independent of Gaussian surface radius or external charges."
      },
      {
        "label": "Gauss's Law Field Results (Wire, Sheet, Shell)",
        "expr": "Line charge: E = λ / (2πε₀r);   Infinite thin sheet: E = σ / (2ε₀);   Spherical shell: E_in = 0, E_out = Q/(4πε₀r²)",
        "note": "Sheet field is uniform and independent of distance r."
      }
    ],
    "tableTitle": "Core Electrostatic Laws, Dipole Fields, and Gauss's Law Field Expressions",
    "tableHeaders": [
      "Physical System / Law",
      "Vector / Scalar Formula",
      "SI Unit & Dimensional Note",
      "Distance Dependence & Direction"
    ],
    "tableRows": [
      [
        "Coulomb's Force & Field",
        "F = (1/4πε₀)(q₁q₂/r²);  E = F/q₀ = (1/4πε₀)(q/r²)",
        "F in N; E in N/C or V/m; 1/4πε₀ = 9×10⁹ N·m²/C²",
        "E ∝ 1/r²; radially outward for +q, inward for −q"
      ],
      [
        "Electric Dipole Moment",
        "p = q × (2a)  (directed from −q to +q)",
        "Coulomb-metre (C·m) [L T A]",
        "Vector quantity pointing from negative to positive charge"
      ],
      [
        "Dipole Field (Axial vs. Eq.)",
        "E_axial = (1/4πε₀)(2p/r³);  E_eq = (1/4πε₀)(p/r³) (for r ≫ a)",
        "N/C or V/m",
        "E_axial = 2 E_eq; E_axial is parallel to p, E_eq is antiparallel to p"
      ],
      [
        "Dipole in Uniform Field E",
        "Torque τ = p × E (τ = pE sin θ);  U = −p · E = −pE cos θ",
        "τ in N·m; U in Joule (J)",
        "Stable equilibrium at θ = 0°; unstable equilibrium at θ = 180°"
      ],
      [
        "Gauss's Law & Applications",
        "Φ_E = ∮ E · dA = q_enclosed / ε₀",
        "Flux Φ_E in N·m²/C or V·m",
        "Line charge: E = λ/(2πε₀r); Infinite sheet: E = σ/(2ε₀)"
      ]
    ],
    "keyPoints": [
      {
        "title": "Why Two Electric Field Lines Can Never Intersect",
        "detail": "Electric field lines start on positive charges and end on negative charges, never forming closed loops in electrostatics. The tangent to a field line at any point gives the unique direction of the net electric field E at that point. If two field lines intersected, two tangents could be drawn at the intersection point, implying two simultaneous directions for the net electric field at a single point—which is physically impossible."
      },
      {
        "title": "Electric Dipole in a Uniform vs. Non-Uniform Electric Field",
        "detail": "An electric dipole consists of two equal and opposite charges −q and +q separated by a small distance 2a, with dipole moment p = q(2a) directed from −q to +q. In a UNIFORM electric field E, the forces +qE and −qE cancel, so the net translational force is ALWAYS zero (F_net = 0), while the torque τ = p × E (magnitude pE sin θ) aligns p with E. In a non-uniform field, both net force and net torque are generally non-zero."
      },
      {
        "title": "Statement of Gauss's Law and Independence from Radius",
        "detail": "Gauss's law states that the total electric flux Φ_E = ∮ E · dA through any closed surface (Gaussian surface) in free space is equal to 1/ε₀ times the net electric charge enclosed within that surface: Φ_E = q_enclosed / ε₀. The net flux depends ONLY on the net enclosed charge—it is completely independent of the size or shape of the Gaussian surface and of any charges situated outside the surface (though external charges do contribute to E at individual points on the surface)."
      },
      {
        "title": "Three Classic Gauss's Law Results",
        "detail": "(1) Infinitely long straight wire of linear charge density λ: cylindrical Gaussian surface gives E = λ/(2πε₀r) ∝ 1/r; (2) Infinite thin plane sheet of surface charge density σ: pillbox Gaussian surface gives E = σ/(2ε₀), completely independent of distance r from the sheet; (3) Uniformly charged thin spherical shell of radius R: E = 0 for all internal points (r < R) because q_enclosed = 0, and E = (1/4πε₀)(Q/r²) outside (r ≥ R)."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "State Gauss's law in electrostatics and write the SI unit of electric dipole moment.",
        "solution": "Gauss's law states that the total electric flux through any closed surface enclosing a net charge q is Φ_E = q / ε₀. The SI unit of electric dipole moment (p = q × 2a) is coulomb-metre (C·m)."
      },
      {
        "tag": "Dipole enclosing Flux",
        "marks": 3,
        "question": "An electric dipole of dipole moment 4 × 10⁻⁹ C·m is enclosed inside a spherical Gaussian surface of radius 10 cm. What is the net electric flux through the sphere?",
        "solution": "An electric dipole consists of charges +q and −q, so the net enclosed charge is q_enclosed = +q + (−q) = 0. By Gauss's law, Φ_E = q_enclosed / ε₀ = 0."
      },
      {
        "tag": "CBSE Board 3-Mark Derivation",
        "marks": 3,
        "question": "Use Gauss's law to derive the expression for the electric field due to a uniformly charged infinite plane thin sheet of surface charge density σ.",
        "solution": "Choose a cylindrical Gaussian 'pillbox' of cross-sectional area A piercing the sheet perpendicularly, extending distance r on both sides. By symmetry, E points normal to the sheet outward on both flat end caps (so E ∥ dA on both caps) and is parallel to the curved surface (so E ⊥ dA on the curved wall, giving zero flux). Total flux Φ_E = EA + EA = 2EA. Enclosed charge q = σA. By Gauss's law, 2EA = σA/ε₀ ⇒ E = σ / (2ε₀), independent of distance r."
      }
    ],
    "examWatchOut": "In physics, the electric dipole moment vector p points from the NEGATIVE charge (−q) to the POSITIVE charge (+q), opposite to the direction of the internal electric field between the charges.",
    "pdfUrl": "/revision/cheat-sheets/12/physics/electrostatics.pdf"
  },
  {
    "chapterSlug": "current-electricity",
    "chapterName": "Current Electricity",
    "classLevel": 12,
    "subjectId": "physics-12",
    "subjectName": "Physics",
    "subjectSlug": "physics",
    "subtitle": "Drift Velocity, Mobility, Microscopic Ohm's Law, Temperature Dependence of Resistivity, Cells, and Kirchhoff's Rules",
    "overview": "When an electric field E is applied across a conductor, free electrons experience a steady average drift velocity v_d superposed on their random thermal motion, producing an electric current I = n·e·A·v_d. Circuit networks with multiple cells and branches are governed by Kirchhoff's junction and loop rules.",
    "formulas": [
      {
        "label": "Drift Velocity, Current & Mobility",
        "expr": "v_d = −(eE / m)τ;     I = n · e · A · v_d;     Mobility μ = |v_d| / E = eτ / m",
        "note": "Current density J = I / A = σE."
      },
      {
        "label": "Microscopic Resistivity & Temp Dependence",
        "expr": "ρ = m / (n · e² · τ);     R_T = R₀ [ 1 + α(T − T₀) ]",
        "note": "Metals: α > 0 (ρ rises with T); Semiconductors: α < 0 (ρ drops with T)."
      },
      {
        "label": "Cell EMF, Internal Resistance & Terminal V",
        "expr": "Discharging: V = ε − I·r;   Charging: V = ε + I·r;   r = R (ε/V − 1)",
        "note": "Current in simple circuit: I = ε / (R + r)."
      },
      {
        "label": "Cells in Series & Parallel",
        "expr": "Series: ε_eq = ε₁ + ε₂,  r_eq = r₁ + r₂;     Parallel: ε_eq/r_eq = ε₁/r₁ + ε₂/r₂,  1/r_eq = 1/r₁ + 1/r₂",
        "note": "Use series when R ≫ r; use parallel when R ≪ r."
      },
      {
        "label": "Kirchhoff's Rules & Wheatstone Bridge",
        "expr": "Junction Rule (KCL): Σ I = 0 [Charge conservation];   Loop Rule (KVL): Σ ΔV = 0 [Energy conservation];   Bridge: P/Q = R/S",
        "note": "At bridge balance, galvanometer current I_g = 0."
      }
    ],
    "tableTitle": "Microscopic Transport Equations, Cell Terminal Voltage, and Bridge Balance Conditions",
    "tableHeaders": [
      "Concept / Law",
      "Mathematical Formula",
      "Key Variables & Symbols",
      "Conservation Principle / Physical Meaning"
    ],
    "tableRows": [
      [
        "Drift Velocity & Current",
        "v_d = −(eE/m)τ;   I = n·e·A·v_d;   J = σE",
        "n = electron density, τ = relaxation time",
        "Current density J = I/A is a vector along E"
      ],
      [
        "Mobility & Resistivity",
        "μ = |v_d|/E = eτ/m;   ρ = m / (n·e²·τ)",
        "μ in m²V⁻¹s⁻¹; ρ in Ω·m",
        "Metals: T↑ ⇒ τ↓ ⇒ ρ↑; Semiconductors: T↑ ⇒ n↑↑ ⇒ ρ↓"
      ],
      [
        "Cell EMF & Terminal V",
        "V = ε − I·r (discharging);  V = ε + I·r (charging)",
        "ε = EMF (open circuit), r = internal resistance",
        "Current in circuit: I = ε / (R + r)"
      ],
      [
        "Kirchhoff's 1st Rule (KCL)",
        "Σ I = 0 at any junction (Σ I_in = Σ I_out)",
        "Node / junction current balance",
        "Based on Law of Conservation of Electric Charge"
      ],
      [
        "Kirchhoff's 2nd Rule (KVL)",
        "Σ ΔV = 0 around any closed loop",
        "Closed mesh potential changes",
        "Based on Law of Conservation of Energy (electrostatic field is conservative)"
      ],
      [
        "Wheatstone Bridge Balance",
        "P / Q = R / S  (when galvanometer current I_g = 0)",
        "Four bridge arms P, Q, R, S",
        "Central galvanometer arm carries zero current and can be removed"
      ]
    ],
    "keyPoints": [
      {
        "title": "Why Resistivity Increases with Temperature in Metals but Decreases in Semiconductors",
        "detail": "From the microscopic formula ρ = m/(n·e²·τ), resistivity depends inversely on free-carrier concentration n and average relaxation time τ between collisions. In metallic conductors, n is huge and nearly independent of temperature, but increasing temperature increases thermal agitation and collision frequency, decreasing τ and increasing ρ. In semiconductors (Si, Ge), raising temperature exponentially increases the number density n of charge carriers, which overwhelms the small decrease in τ and causes ρ to drop sharply. Alloys like Constantan and Manganin have very high resistivity and a negligible temperature coefficient α, making them ideal for standard resistance coils."
      },
      {
        "title": "Internal Resistance of a Cell and Terminal Potential Difference",
        "detail": "Electromotive force (ε) is the potential difference between the terminals of a cell in an open circuit (when I = 0). When a current I is drawn from the cell, potential drops across the electrolyte's internal resistance r, so the terminal voltage is V = ε − Ir. On a graph of V versus I, the y-intercept gives ε and the negative slope gives the internal resistance r."
      },
      {
        "title": "Cells in Series vs. Cells in Parallel",
        "detail": "For n identical cells (each of EMF ε and internal resistance r): in series, ε_eq = nε and r_eq = nr; in parallel, ε_eq = ε and r_eq = r/n. For two unequal cells in parallel, ε_eq/r_eq = ε₁/r₁ + ε₂/r₂ and 1/r_eq = 1/r₁ + 1/r₂."
      },
      {
        "title": "Kirchhoff's Rules and Wheatstone Bridge Sensitivity",
        "detail": "Kirchhoff's first rule (Junction Rule, ΣI = 0) expresses conservation of electric charge because charge cannot accumulate at a node in steady state. Kirchhoff's second rule (Loop Rule, ΣΔV = 0) expresses conservation of energy. A Wheatstone bridge is balanced when zero current flows through the central galvanometer (I_g = 0), which occurs when the ratio of resistances in adjacent arms is equal: R₁/R₂ = R₃/R₄."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "State the conservation laws on which Kirchhoff's first rule (junction rule) and second rule (loop rule) are based.",
        "solution": "Kirchhoff's first rule (ΣI = 0 at a junction) is based on the conservation of electric charge. Kirchhoff's second rule (ΣΔV = 0 around a closed loop) is based on the conservation of energy."
      },
      {
        "tag": "Cell Terminal Voltage",
        "marks": 3,
        "question": "A battery of EMF 10 V and internal resistance 3 Ω is connected to a resistor. If the current in the circuit is 0.5 A, find the resistance R of the resistor and the terminal voltage V of the battery.",
        "solution": "Using I = ε/(R + r) gives 0.5 = 10/(R + 3) ⇒ R + 3 = 20 ⇒ R = 17 Ω. Terminal voltage V = ε − Ir = 10 − (0.5)(3) = 8.5 V (or V = IR = 0.5 × 17 = 8.5 V)."
      },
      {
        "tag": "CBSE Board 3-Mark Derivation",
        "marks": 3,
        "question": "Derive the relation between electric current I and drift velocity v_d of free electrons in a metallic conductor.",
        "solution": "Consider a conductor of length L, cross-sectional area A, and free electron number density n (electrons per unit volume). Volume of conductor = A·L, total free electrons = n·A·L, and total mobile charge Q = n·A·L·e. Under drift speed v_d, electrons traverse length L in time t = L / v_d. Therefore, current I = Q / t = (n·A·L·e) / (L / v_d) = n·e·A·v_d."
      }
    ],
    "examWatchOut": "When traversing a resistor in the SAME direction as the assumed current I in a Kirchhoff loop, the potential drops (−IR); when traversing from the negative terminal to the positive terminal inside a cell, the potential rises (+ε).",
    "pdfUrl": "/revision/cheat-sheets/12/physics/current-electricity.pdf"
  },
  {
    "chapterSlug": "ray-optics",
    "chapterName": "Ray Optics and Optical Instruments",
    "classLevel": 12,
    "subjectId": "physics-12",
    "subjectName": "Physics",
    "subjectSlug": "physics",
    "subtitle": "Total Internal Reflection (TIR), Spherical Refraction, Lens Maker's Formula, Prism Deviation, and Microscopes/Telescopes",
    "overview": "Ray optics models light propagation along rectilinear rays to explain total internal reflection in optical fibres, image formation at spherical refracting surfaces and thin lenses, dispersion and minimum deviation in prisms, and angular magnification in compound microscopes and astronomical telescopes.",
    "formulas": [
      {
        "label": "Critical Angle & Total Internal Reflection (TIR)",
        "expr": "sin i_c = n_rarer / n_denser = 1 / n;     TIR occurs when Denser→Rarer and i > i_c",
        "note": "Used in optical fibres, prisms, and sparkling of diamonds."
      },
      {
        "label": "Spherical Refracting Surface Equation",
        "expr": "n₂ / v − n₁ / u = (n₂ − n₁) / R",
        "note": "Light travels from medium of refractive index n₁ into medium n₂."
      },
      {
        "label": "Lens Maker's Formula",
        "expr": "1 / f = (n₂ / n₁ − 1) (1 / R₁ − 1 / R₂)",
        "note": "For biconvex lens, R₁ is positive (+) and R₂ is negative (−)."
      },
      {
        "label": "Refraction & Dispersion Through a Prism",
        "expr": "i + e = A + δ;     At minimum deviation (δ = δ_m):  n = sin[(A + δ_m)/2] / sin(A/2)",
        "note": "At δ = δ_m, i = e and r₁ = r₂ = A/2; thin prism: δ = (n − 1)A."
      },
      {
        "label": "Compound Microscope & Astronomical Telescope",
        "expr": "Microscope: m = (L / f_o)(1 + D / f_e);     Telescope: m = f_o / f_e (normal, L = f_o + f_e)  or  (f_o / f_e)(1 + f_e / D)",
        "note": "Least distance of distinct vision D = 25 cm."
      }
    ],
    "tableTitle": "Master Equations of Ray Optics and Optical Instruments for Class 12 Board Derivations",
    "tableHeaders": [
      "Optical System",
      "Governing Equation",
      "Variable Definitions",
      "Key Physical / Design Condition"
    ],
    "tableRows": [
      [
        "Total Internal Reflection",
        "sin i_c = n_rarer / n_denser = 1 / n",
        "i_c = critical angle (for r = 90°)",
        "Ray must go Denser → Rarer AND angle i > i_c"
      ],
      [
        "Spherical Refracting Surface",
        "n₂/v − n₁/u = (n₂ − n₁) / R",
        "Light travels from medium n₁ to medium n₂",
        "Foundation step for deriving Lens Maker's formula"
      ],
      [
        "Lens Maker's Formula",
        "1/f = (n₂₁ − 1)(1/R₁ − 1/R₂) = (n₂/n₁ − 1)(1/R₁ − 1/R₂)",
        "R₁, R₂ = radii of curvature with sign",
        "f increases (and power decreases) when lens is immersed in water"
      ],
      [
        "Refraction Through a Prism",
        "i + e = A + δ;   n = sin[(A + δ_m)/2] / sin(A/2)",
        "A = prism angle, δ_m = minimum deviation",
        "At minimum deviation δ = δ_m: i = e and r₁ = r₂ = A/2"
      ],
      [
        "Compound Microscope",
        "m = m_o × m_e = (L/f_o)(1 + D/f_e)  or  (L/f_o)(D/f_e)",
        "D = 25 cm (least distance of distinct vision)",
        "Both objective f_o and eyepiece f_e have short focal lengths (f_o < f_e)"
      ],
      [
        "Astronomical Telescope",
        "m = f_o / f_e (normal adjustment);   L = f_o + f_e",
        "f_o = objective focal length, f_e = eyepiece",
        "Large f_o for high magnification & large aperture for high resolving/light power"
      ]
    ],
    "keyPoints": [
      {
        "title": "Two Essential Conditions for Total Internal Reflection (TIR) and Optical Fibres",
        "detail": "Total internal reflection occurs when: (1) Light travels from an optically denser medium to an optically rarer medium (n₁ > n₂), so the refracted ray bends away from the normal; and (2) The angle of incidence i in the denser medium is strictly greater than the critical angle i_c, where sin i_c = n₂/n₁. Optical fibres consist of a high-refractive-index glass/silica core surrounded by a lower-refractive-index cladding, transmitting optical signals over long distances via repeated total internal reflection with negligible energy loss."
      },
      {
        "title": "Effect of Immersing a Lens in a Liquid on Focal Length",
        "detail": "By the Lens Maker's formula, 1/f ∝ (n_lens / n_medium − 1). When a glass convex lens (n_g = 1.5) is immersed in water (n_w = 1.33), the relative refractive index n_gw = 1.5/1.33 = 1.125 is smaller than in air (1.5), so (n_gw − 1) decreases and the focal length f INCREASES (approximately fourfold, from f to ~4f) while the lens remains converging. If immersed in a medium of higher refractive index than the lens (n_medium > n_lens), (n₂/n₁ − 1) becomes negative—so a convex lens behaves as a diverging lens and a concave lens behaves as a converging lens!"
      },
      {
        "title": "Minimum Deviation in a Triangular Prism",
        "detail": "As the angle of incidence i on a prism increases, the angle of deviation δ first decreases, reaches a unique minimum value δ_m, and then increases. At the minimum deviation position (δ = δ_m), the ray passes symmetrically through the prism parallel to its base, so i = e and r₁ = r₂ = A/2. For a thin prism (small A), δ = (n − 1)A."
      },
      {
        "title": "Why Reflecting Telescopes (Cassegrain) Outperform Refracting Telescopes",
        "detail": "Large-aperture astronomical telescopes using parabolic mirrors (reflecting telescopes) are free from chromatic aberration (since reflection does not depend on wavelength), reduce spherical aberration, suffer no light absorption through thick glass lenses, and are much lighter and easier to support mechanically around their entire back surface."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "State the two essential conditions required for total internal reflection of light and name the phenomenon used in optical fibres.",
        "solution": "(1) Light must travel from an optically denser medium to an optically rarer medium; and (2) The angle of incidence in the denser medium must exceed the critical angle (i > i_c). Optical fibres transmit light signals via Total Internal Reflection."
      },
      {
        "tag": "Lens Maker's Numerical",
        "marks": 3,
        "question": "A double convex lens has radii of curvature 20 cm and 30 cm and is made of glass of refractive index 1.5. Find its focal length in air.",
        "solution": "By Cartesian sign convention, R₁ = +20 cm and R₂ = −30 cm. Using 1/f = (n − 1)(1/R₁ − 1/R₂) gives 1/f = (1.5 − 1)[1/20 − (−1/30)] = 0.5 × (5/60) = 1/24, so f = +24 cm."
      },
      {
        "tag": "CBSE Board 5-Mark Derivation",
        "marks": 5,
        "question": "Derive the Lens Maker's formula 1/f = (n₂₁ − 1)(1/R₁ − 1/R₂) for a thin double convex lens.",
        "solution": "Refraction at the first spherical surface (radius R₁, from medium n₁ to lens n₂) forms an intermediate image at v₁: n₂/v₁ − n₁/u = (n₂ − n₁)/R₁ ...(1). Treating v₁ as the virtual object for the second surface (radius R₂, from lens n₂ back to medium n₁) gives n₁/v − n₂/v₁ = (n₁ − n₂)/R₂ = −(n₂ − n₁)/R₂ ...(2). Adding (1) and (2) cancels n₂/v₁: n₁(1/v − 1/u) = (n₂ − n₁)(1/R₁ − 1/R₂). Dividing by n₁ and setting 1/v − 1/u = 1/f gives 1/f = (n₂/n₁ − 1)(1/R₁ − 1/R₂)."
      }
    ],
    "examWatchOut": "For a biconvex (double convex) lens, the first surface curves to the right (R₁ > 0) and the second surface curves to the left (R₂ < 0), so 1/R₁ − 1/R₂ becomes 1/|R₁| + 1/|R₂|—never subtract the magnitudes!",
    "pdfUrl": "/revision/cheat-sheets/12/physics/ray-optics.pdf"
  },
  {
    "chapterSlug": "solutions-12",
    "chapterName": "Solutions",
    "classLevel": 12,
    "subjectId": "chemistry-12",
    "subjectName": "Chemistry",
    "subjectSlug": "chemistry",
    "subtitle": "Concentration Terms, Henry's & Raoult's Laws, Ideal vs. Non-Ideal Solutions, Colligative Properties, and Van't Hoff Factor",
    "overview": "A solution is a homogeneous mixture of two or more components. While vapour-pressure equilibria of gas-liquid and liquid-liquid solutions follow Henry's Law and Raoult's Law, the four colligative properties of dilute solutions depend strictly on the total number of solute particles relative to solvent particles—requiring the van't Hoff factor i when electrolytes dissociate or associate.",
    "formulas": [
      {
        "label": "Molality (m) vs. Molarity (M)",
        "expr": "Molality m = n₂ / w₁(kg solvent) [T-independent];     Molarity M = n₂ / V(L solution) [T-dependent]",
        "note": "Mole fraction χ_A = n_A / (n_A + n_B) satisfies χ_A + χ_B = 1."
      },
      {
        "label": "Henry's Law & Raoult's Law",
        "expr": "Henry: p = K_H · χ_gas;     Raoult: p_total = p_A⁰ χ_A + p_B⁰ χ_B",
        "note": "Gas solubility decreases with rising T because K_H increases."
      },
      {
        "label": "Relative Lowering of Vapour Pressure",
        "expr": "(p₁⁰ − p₁) / p₁⁰ = i · χ₂ ≈ i · (n₂ / n₁) = i · (w₂ × M₁) / (M₂ × w₁)",
        "note": "Colligative property 1."
      },
      {
        "label": "Elevation of Boiling Point & Depression of Freezing Point",
        "expr": "ΔT_b = i · K_b · m = T_b − T_b⁰;     ΔT_f = i · K_f · m = T_f⁰ − T_f",
        "note": "K_b = ebullioscopic constant; K_f = cryoscopic constant (K kg mol⁻¹)."
      },
      {
        "label": "Osmotic Pressure & Van't Hoff Factor (i)",
        "expr": "Π = i · C · R · T = i · (n₂ / V) R T;     Dissociation: i = 1 + (n − 1)α;     Association: i = 1 − (1 − 1/n)α",
        "note": "i > 1 for dissociation (NaCl→2); i < 1 for association (ethanoic acid in benzene→0.5)."
      }
    ],
    "tableTitle": "The Four Colligative Properties (Modified with Van't Hoff Factor i) and Concentration Units",
    "tableHeaders": [
      "Property / Term",
      "Governing Equation",
      "Temperature Dependence / Key Constant",
      "Molar Mass / Practical Application"
    ],
    "tableRows": [
      [
        "Molarity (M) vs. Molality (m)",
        "M = n₂ / V(L);   m = n₂ / w₁(kg solvent)",
        "Molality (m) & Mole Fraction (χ) are T-INDEPENDENT",
        "Molarity changes with T because liquid volume expands"
      ],
      [
        "Henry's & Raoult's Laws",
        "p = K_H · χ_gas;   p_A = p_A⁰ · χ_A",
        "As T ↑, K_H ↑, so gas solubility in liquid DECREASES",
        "Scuba divers use He-diluted air to prevent 'bends'"
      ],
      [
        "Relative Lowering of VP",
        "(p₁⁰ − p₁) / p₁⁰ = i · χ₂ ≈ i · (n₂ / n₁)",
        "Proportional to mole fraction of non-volatile solute",
        "Direct vapour pressure lowering upon adding solute"
      ],
      [
        "Elevation of Boiling Point",
        "ΔT_b = T_b − T_b⁰ = i · K_b · m",
        "K_b = ebullioscopic (molal elevation) constant (K kg mol⁻¹)",
        "Adding salt raises the boiling point of water"
      ],
      [
        "Depression of Freezing Point",
        "ΔT_f = T_f⁰ − T_f = i · K_f · m",
        "K_f = cryoscopic (molal depression) constant (K kg mol⁻¹)",
        "Ethylene glycol antifreeze in radiators; salting icy roads"
      ],
      [
        "Osmotic Pressure (Π)",
        "Π = i · C · R · T = i · (n₂/V) · R · T",
        "Measured at room T using molality/molarity",
        "Best method for molar mass of proteins/polymers; Reverse Osmosis"
      ]
    ],
    "keyPoints": [
      {
        "title": "Why Molality Is Independent of Temperature While Molarity Is Not",
        "detail": "Molality (m = moles of solute per kg of solvent) and mole fraction (χ) are defined strictly in terms of mass and moles, which do not change with temperature. Molarity (M = moles of solute per litre of solution) contains solution volume V in the denominator, which expands on heating, causing molarity to decrease as temperature rises."
      },
      {
        "title": "Ideal vs. Non-Ideal Solutions and Azeotropes",
        "detail": "Ideal solutions obey Raoult's law over all concentrations with ΔH_mix = 0 and ΔV_mix = 0 (e.g., n-hexane + n-heptane, bromoethane + chloroethane). Non-ideal solutions show: (1) Positive deviation (A–B interactions weaker than A–A and B–B, ΔH_mix > 0, ΔV_mix > 0, e.g., ethanol + acetone or ethanol + water), forming minimum-boiling azeotropes; or (2) Negative deviation (A–B interactions stronger than A–A and B–B due to H-bonding, ΔH_mix < 0, ΔV_mix < 0, e.g., chloroform + acetone or nitric acid + water), forming maximum-boiling azeotropes."
      },
      {
        "title": "Osmosis, Isotonic Solutions, and Reverse Osmosis",
        "detail": "Osmosis is the spontaneous net flow of solvent molecules through a semipermeable membrane from a region of lower solute concentration (pure solvent) to higher solute concentration. Two solutions having the same osmotic pressure at a given temperature are isotonic (human red blood cells are isotonic with 0.9% mass/volume NaCl solution; in >0.9% hypertonic solution cells shrink/crenate, and in <0.9% hypotonic solution cells swell/hemolyze). If external pressure greater than osmotic pressure (P > Π) is applied on the solution side, pure solvent is forced out through the membrane—this is Reverse Osmosis, used in desalination of seawater."
      },
      {
        "title": "Van't Hoff Factor (i) for Dissociation and Association",
        "detail": "Colligative properties depend solely on the number of solute particles in solution, not their chemical nature. The van't Hoff factor is i = (Observed colligative property)/(Calculated colligative property) = (Normal molar mass)/(Abnormal molar mass). For dissociation into n ions with degree of dissociation α, i = 1 + (n − 1)α > 1 (e.g., for strong electrolytes in dilute solution: NaCl → 2, BaCl₂ or K₂SO₄ → 3). For association of n molecules into a dimer/polymer with degree of association α, i = 1 − (1 − 1/n)α < 1 (e.g., ethanoic/benzoic acid dimerizes in benzene via hydrogen bonding, giving i ≈ 0.5)."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "Which concentration term is independent of temperature, and what do colligative properties of a dilute solution depend upon?",
        "solution": "Molality (and mole fraction) is independent of temperature because it depends on mass rather than volume. Colligative properties depend solely on the number of solute particles relative to solvent particles, not their chemical identity."
      },
      {
        "tag": "Freezing Point Depression with Electrolyte",
        "marks": 3,
        "question": "Calculate the freezing point of an aqueous solution containing 0.1 mol of KCl in 1 kg of water, assuming complete dissociation (K_f for water = 1.86 K kg mol⁻¹).",
        "solution": "KCl dissociates completely into K⁺ + Cl⁻, so van't Hoff factor i = 2. Molality m = 0.1 mol / 1 kg = 0.1 m. Thus ΔT_f = i · K_f · m = 2 × 1.86 × 0.1 = 0.372 K. Freezing point T_f = 273.15 K − 0.372 K = 272.778 K (or −0.372°C)."
      },
      {
        "tag": "CBSE Board 3-Mark Numerical",
        "marks": 3,
        "question": "30 g of urea (M = 60 g mol⁻¹) is dissolved in 846 g of water. Calculate the vapour pressure of water for this solution if vapour pressure of pure water at 298 K is 23.8 mm Hg.",
        "solution": "Moles of urea n₂ = 30 / 60 = 0.5 mol; moles of water n₁ = 846 / 18 = 47.0 mol. By Raoult's law for relative lowering of vapour pressure, (p₁⁰ − p₁) / p₁⁰ = n₂ / (n₁ + n₂) = 0.5 / 47.5 = 1 / 95. Thus 23.8 − p₁ = 23.8 / 95 = 0.2505 mm Hg ⇒ p₁ = 23.8 − 0.2505 = 23.55 mm Hg."
      }
    ],
    "examWatchOut": "Remember that ΔT_b increases the boiling point (T_b = T_b⁰ + ΔT_b), whereas ΔT_f lowers the freezing point (T_f = T_f⁰ − ΔT_f). Never add ΔT_f to 273.15 K!",
    "pdfUrl": "/revision/cheat-sheets/12/chemistry/solutions-12.pdf"
  },
  {
    "chapterSlug": "electrochemistry",
    "chapterName": "Electrochemistry",
    "classLevel": 12,
    "subjectId": "chemistry-12",
    "subjectName": "Chemistry",
    "subjectSlug": "chemistry",
    "subtitle": "Galvanic Cells, Nernst Equation, Gibbs Energy, Molar Conductivity, Kohlrausch's Law, and Faraday's Laws of Electrolysis",
    "overview": "Electrochemistry bridges chemical energy and electrical energy: Galvanic (voltaic) cells convert the Gibbs free energy of a spontaneous redox reaction (ΔG < 0) into electrical work, whereas Electrolytic cells use an external DC voltage to drive a non-spontaneous chemical decomposition.",
    "formulas": [
      {
        "label": "Standard Cell Potential & Gibbs Energy",
        "expr": "E°_cell = E°_cathode − E°_anode;     Δ_rG° = −n · F · E°_cell = −2.303 RT log₁₀ K_c",
        "note": "F = 96500 C mol⁻¹; Oxidation at Anode (−), Reduction at Cathode (+)."
      },
      {
        "label": "Nernst Equation at 298 K",
        "expr": "E_cell = E°_cell − (0.059 / n) log₁₀ ( [Products] / [Reactants] )",
        "note": "At chemical equilibrium, E_cell = 0 and E°_cell = (0.059 / n) log₁₀ K_c."
      },
      {
        "label": "Conductivity (κ) & Molar Conductivity (Λ_m)",
        "expr": "κ = (1 / R)(l / A)  [S cm⁻¹];     Λ_m = (κ × 1000) / M  [S cm² mol⁻¹]",
        "note": "Upon dilution (M↓): κ decreases, whereas Λ_m increases."
      },
      {
        "label": "Kohlrausch's Law & Weak Electrolyte Dissociation",
        "expr": "Λ_m° = ν₊ λ₊° + ν₋ λ₋°;     α = Λ_m / Λ_m°;     K_a = (C α²) / (1 − α)",
        "note": "Each ion contributes independently at infinite dilution."
      },
      {
        "label": "Faraday's First & Second Laws of Electrolysis",
        "expr": "w = Z · I · t = (M_molar × I × t) / (n × 96500);     w₁ / w₂ = E₁ / E₂",
        "note": "1 Faraday (96500 C) deposits 1 gram-equivalent (1 mol of Mⁿ⁺ requires n F)."
      }
    ],
    "tableTitle": "Core Electrochemical Equations: Cell Potential, Nernst Equation, Conductivity, and Electrolysis",
    "tableHeaders": [
      "Concept / Law",
      "Mathematical Formula (at 298 K)",
      "Units & Constants",
      "Behaviour / Physical Interpretation"
    ],
    "tableRows": [
      [
        "Standard Cell Potential",
        "E°_cell = E°_cathode − E°_anode = E°_right − E°_left",
        "Volt (V); Oxidation at Anode (−), Reduction at Cathode (+)",
        "Spontaneous reaction requires E°_cell > 0"
      ],
      [
        "Nernst Equation (298 K)",
        "E_cell = E°_cell − (0.059 / n) log₁₀ Q",
        "n = moles of e⁻ transferred; Q = [Products]/[Reactants]",
        "At equilibrium: E_cell = 0 and E°_cell = (0.059/n) log K_c"
      ],
      [
        "Gibbs Free Energy & Work",
        "Δ_rG° = −n · F · E°_cell = −2.303 RT log₁₀ K_c",
        "F = 96487 ≈ 96500 C mol⁻¹; Δ_rG° in J/mol",
        "|Δ_rG| equals maximum useful electrical work W_max"
      ],
      [
        "Conductivity & Molar Λ_m",
        "κ = (1/R)(l/A) = G · G*;   Λ_m = (κ × 1000) / M",
        "κ in S cm⁻¹; Λ_m in S cm² mol⁻¹; M = molarity",
        "On dilution (M↓): κ DECREASES, whereas Λ_m INCREASES"
      ],
      [
        "Kohlrausch's Law",
        "Λ_m° = ν₊ λ₊° + ν₋ λ₋°;   α = Λ_m / Λ_m°",
        "Λ_m° = limiting molar conductivity at zero conc.",
        "Finds Λ_m° of weak electrolytes (e.g., CH₃COOH) indirectly"
      ],
      [
        "Faraday's Laws",
        "w = Z · I · t = (M_molar × I × t) / (n × F)",
        "1 F = 96500 C/mol e⁻ = charge on 1 mol of electrons",
        "1 mol of Mⁿ⁺ requires n Faradays of charge for deposition"
      ]
    ],
    "keyPoints": [
      {
        "title": "Galvanic Cell Representation and Electrode Polarity (LOAN Rule)",
        "detail": "In any Galvanic (voltaic) cell—such as the Daniell cell Zn(s) | Zn²⁺(aq) || Cu²⁺(aq) | Cu(s)—memorize LOAN: Left, Oxidation, Anode, Negative. Oxidation ALWAYS takes place at the Anode (negative electrode), and Reduction ALWAYS takes place at the Cathode (positive electrode). Electrons flow in the external wire from Anode to Cathode, while conventional current flows from Cathode to Anode. The salt bridge (containing inert KCl or KNO₃ in agar-agar) completes the internal circuit and maintains electrical neutrality in both half-cells."
      },
      {
        "title": "Why Conductivity (κ) Decreases with Dilution While Molar Conductivity (Λ_m) Increases",
        "detail": "Conductivity κ is the conductance of a unit volume (1 cm³) of solution. Upon dilution, the number of current-carrying ions per unit volume (1 cm³) decreases, so κ ALWAYS decreases with dilution for both strong and weak electrolytes. Conversely, Molar Conductivity Λ_m = κ × V is the conductance of the entire volume V containing 1 mole of electrolyte; as volume V increases upon dilution, ion-ion attraction decreases (for strong electrolytes, following Λ_m = Λ_m° − A√C) or degree of dissociation α increases sharply (for weak electrolytes), so Λ_m ALWAYS increases on dilution."
      },
      {
        "title": "Statement and Applications of Kohlrausch's Law",
        "detail": "Kohlrausch's law of independent migration of ions states that the limiting molar conductivity of an electrolyte at infinite dilution (Λ_m°) can be represented as the sum of the individual contributions of the anion and cation of the electrolyte: Λ_m° = ν₊λ₊° + ν₋λ₋°. Because weak electrolytes like acetic acid (CH₃COOH) have a steep curve that cannot be extrapolated to zero concentration graphically, Kohlrausch's law calculates Λ_m°(CH₃COOH) = Λ_m°(CH₃COONa) + Λ_m°(HCl) − Λ_m°(NaCl), and also determines the degree of dissociation α = Λ_m / Λ_m° and dissociation constant K_a = Cα²/(1 − α)."
      },
      {
        "title": "Batteries and H₂–O₂ Fuel Cells",
        "detail": "Primary batteries (dry cell/Leclanche cell, 1.5 V; mercury button cell, constant 1.35 V because no ions in solution change concentration) are non-rechargeable. Secondary batteries (lead storage battery with Pb anode, PbO₂ cathode, and 38% H₂SO₄; Ni-Cd cell) are rechargeable. The H₂–O₂ Fuel Cell converts the combustion energy of hydrogen directly into electricity at ~70% efficiency with pure water as the only pollution-free product (used in Apollo space missions)."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "In a galvanic cell, at which electrode does oxidation take place, and state Kohlrausch's law of independent migration of ions.",
        "solution": "In a galvanic cell, oxidation takes place at the anode (the negative electrode). Kohlrausch's law states that the limiting molar conductivity of an electrolyte at infinite dilution can be represented as the sum of the individual contributions of the anion and cation of the electrolyte."
      },
      {
        "tag": "Nernst Equation Calculation",
        "marks": 3,
        "question": "Calculate the EMF of the cell Mg(s) | Mg²⁺(0.001 M) || Cu²⁺(0.0001 M) | Cu(s) at 298 K, given E°_cell = 2.71 V.",
        "solution": "The cell reaction is Mg(s) + Cu²⁺(aq) → Mg²⁺(aq) + Cu(s) with n = 2 electrons transferred. Reaction quotient Q = [Mg²⁺]/[Cu²⁺] = 10⁻³ / 10⁻⁴ = 10. By the Nernst equation, E_cell = E°_cell − (0.059/2) log₁₀(10) = 2.71 − 0.0295(1) = 2.6805 V."
      },
      {
        "tag": "CBSE Board 3-Mark Numerical",
        "marks": 3,
        "question": "The conductivity of 0.001028 mol L⁻¹ acetic acid is 4.95 × 10⁻⁵ S cm⁻¹. Calculate its degree of dissociation (α) and dissociation constant (K_a) if Λ_m° for acetic acid is 390.5 S cm² mol⁻¹.",
        "solution": "First find molar conductivity: Λ_m = (κ × 1000) / C = (4.95 × 10⁻⁵ × 1000) / 0.001028 = 48.15 S cm² mol⁻¹. Degree of dissociation α = Λ_m / Λ_m° = 48.15 / 390.5 = 0.1233 (12.33%). Dissociation constant K_a = Cα² / (1 − α) = 0.001028 × (0.1233)² / (1 − 0.1233) = 1.78 × 10⁻⁵ mol L⁻¹."
      }
    ],
    "examWatchOut": "In Δ_rG° = −nFE°_cell, F = 96500 C/mol gives Δ_rG° in JOULES per mole (J mol⁻¹), so divide by 1000 to report the final answer in kJ mol⁻¹.",
    "pdfUrl": "/revision/cheat-sheets/12/chemistry/electrochemistry.pdf"
  },
  {
    "chapterSlug": "chemical-kinetics",
    "chapterName": "Chemical Kinetics",
    "classLevel": 12,
    "subjectId": "chemistry-12",
    "subjectName": "Chemistry",
    "subjectSlug": "chemistry",
    "subtitle": "Rate Law, Order vs. Molecularity, Zero-Order & First-Order Integrated Rate Laws, Half-Life, and Arrhenius Equation",
    "overview": "Chemical kinetics investigates the speed of chemical reactions, the experimental dependence of reaction rate on reactant concentrations (Rate Law), the step-by-step elementary reaction mechanism, and the exponential dependence of the rate constant k on temperature and activation energy E_a.",
    "formulas": [
      {
        "label": "Rate Law & Rate Constant Units",
        "expr": "Rate = −d[R]/dt = k [A]^x [B]^y  (Order n = x + y);     Units of k = (mol L⁻¹)^(1 − n) s⁻¹",
        "note": "Zero order (n=0): mol L⁻¹ s⁻¹; First order (n=1): s⁻¹."
      },
      {
        "label": "Zero-Order Integrated Rate Law & Half-Life",
        "expr": "k = ([R]₀ − [R]) / t;     t_1/2 = [R]₀ / (2k)   (Directly proportional to [R]₀)",
        "note": "Plot of [R] vs. t is a straight line with slope = −k."
      },
      {
        "label": "First-Order Integrated Rate Law & Half-Life",
        "expr": "k = (2.303 / t) log₁₀ ([R]₀ / [R]);     t_1/2 = 0.693 / k   (INDEPENDENT of [R]₀)",
        "note": "For 1st order: t_75% = 2 × t_50%;  t_99% = 2 × t_90%;  t_99.9% = 10 × t_50%."
      },
      {
        "label": "Arrhenius Equation (Temperature Dependence)",
        "expr": "k = A · e^(−E_a / RT);     log₁₀(k₂ / k₁) = [ E_a / (2.303 R) ] · [ (T₂ − T₁) / (T₁ T₂) ]",
        "note": "R = 8.314 J K⁻¹ mol⁻¹; plot of log₁₀ k vs. 1/T has slope = −E_a / (2.303 R)."
      }
    ],
    "tableTitle": "Zero-Order vs. First-Order Kinetics and Rate Constant Unit Master Table",
    "tableHeaders": [
      "Kinetic Property",
      "Zero-Order Reaction (n = 0)",
      "First-Order Reaction (n = 1)",
      "General n-th Order / Arrhenius Rule"
    ],
    "tableRows": [
      [
        "Differential Rate Law",
        "Rate = −d[R]/dt = k[R]⁰ = k",
        "Rate = −d[R]/dt = k[R]¹",
        "Rate = k[A]^x [B]^y  (Order n = x + y)"
      ],
      [
        "Unit of Rate Constant k",
        "mol L⁻¹ s⁻¹  (same as Rate)",
        "s⁻¹  (or min⁻¹, hr⁻¹, independent of conc.)",
        "(mol L⁻¹)^(1 − n) s⁻¹  (memorize for 1-mark MCQs)"
      ],
      [
        "Integrated Rate Law",
        "k = ([R]₀ − [R]) / t   ([R] = −kt + [R]₀)",
        "k = (2.303 / t) log₁₀([R]₀ / [R])",
        "ln[R] = −kt + ln[R]₀"
      ],
      [
        "Half-Life Period (t_1/2)",
        "t_1/2 = [R]₀ / (2k)  (∝ [R]₀)",
        "t_1/2 = 0.693 / k  (INDEPENDENT of [R]₀)",
        "t_1/2 ∝ [R]₀^(1 − n)"
      ],
      [
        "Linear Plot & Slope",
        "[R] vs. t is linear with slope = −k",
        "log₁₀[R] vs. t has slope = −k / 2.303",
        "Arrhenius: log k vs. 1/T has slope = −E_a / (2.303 R)"
      ]
    ],
    "keyPoints": [
      {
        "title": "Distinguishing Order of Reaction from Molecularity",
        "detail": "(1) Order of a reaction is the sum of powers of the concentration of the reactants in the experimentally determined rate law expression (n = x + y); it is an experimental quantity that can be zero, a positive integer, or even a fraction, and applies to both elementary and complex multi-step reactions. (2) Molecularity is the number of reacting species (atoms, ions, or molecules) taking part in an elementary reaction that must collide simultaneously to bring about a chemical reaction; it is a theoretical concept that is always a small positive integer (1, 2, or rarely 3), can never be zero or fractional, and has no meaning for overall complex reactions (whose overall rate is controlled by the slowest step, called the Rate-Determining Step)."
      },
      {
        "title": "First-Order Half-Life Independence and Time Ratios",
        "detail": "For a first-order reaction, substituting [R] = [R]₀/2 into k = (2.303/t) log([R]₀/[R]) gives t_1/2 = (2.303/k) log 2 = 0.693/k, which does not contain [R]₀ at all. Key board relationships for first-order reactions: (1) Time for 75% completion is exactly 2 half-lives (t_75% = 2 × t_50%); (2) Time for 99% completion is twice the time for 90% completion (t_99% = 2 × t_90%) because log(100/1) = 2 = 2 log(100/10); (3) Time for 99.9% completion is 10 half-lives (t_99.9% ≈ 10 × t_50%)."
      },
      {
        "title": "Pseudo First-Order Reactions",
        "detail": "A reaction that is truly bimolecular (molecularity = 2) but behaves kinetically as a first-order reaction because one reactant (usually the solvent water) is present in such large excess that its concentration remains practically constant during the reaction is called a pseudo first-order reaction. Classic examples: acid-catalyzed hydrolysis of ethyl acetate (CH₃COOC₂H₅ + H₂O --(H⁺)--> CH₃COOH + C₂H₅OH) and inversion of cane sugar (sucrose)."
      },
      {
        "title": "Arrhenius Equation and Role of a Catalyst",
        "detail": "The temperature dependence of the rate constant is given by k = A·exp(−E_a / RT), or in two-temperature logarithmic form: log₁₀(k₂/k₁) = [E_a / (2.303 R)] · [(T₂ − T₁)/(T₁T₂)], where R = 8.314 J K⁻¹ mol⁻¹. A positive catalyst increases the reaction rate by providing an alternative reaction pathway with a LOWER activation energy (E_a), thereby increasing the fraction of colliding molecules possessing energy ≥ E_a without altering the Gibbs energy change (ΔG) or equilibrium constant of the reaction."
      }
    ],
    "importantQuestions": [
      {
        "tag": "Board PYQ 2023",
        "marks": 2,
        "question": "How does the half-life period (t_1/2) of a first-order reaction depend on the initial concentration of the reactant, and what happens to t_1/2 if the initial concentration is doubled?",
        "solution": "For a first-order reaction, t_1/2 = 0.693 / k, which is completely independent of the initial concentration [R]₀. Therefore, doubling the initial concentration leaves t_1/2 unchanged."
      },
      {
        "tag": "First-Order Rate Calculation",
        "marks": 3,
        "question": "A first-order reaction is 40% complete in 50 minutes. Calculate the rate constant k and the time required for 80% completion (given log 10 = 1, log 6 = 0.778, log 2 = 0.301).",
        "solution": "At 40% completion, if [R]₀ = 100, the remaining concentration [R] = 100 − 40 = 60. Thus k = (2.303/50) log(100/60) = (2.303/50)(1 − 0.778) = (2.303 × 0.222)/50 = 0.0102 min⁻¹. For 80% completion, [R] = 20, so t_80% = (2.303/k) log(100/20) = (2.303/k) log 5 = 50 × (0.699 / 0.222) ≈ 157.4 minutes."
      },
      {
        "tag": "CBSE Board 3-Mark Proof",
        "marks": 3,
        "question": "Show that for a first-order reaction, the time required for 99.9% completion is about 10 times its half-life (t_1/2).",
        "solution": "For 99.9% completion, if [R]₀ = 100, remaining [R] = 100 − 99.9 = 0.1. Using the first-order integrated rate law: t_99.9% = (2.303 / k) log₁₀(100 / 0.1) = (2.303 / k) log₁₀(10³) = (2.303 × 3) / k = 6.909 / k. Since half-life t_1/2 = (2.303 / k) log₁₀ 2 = (2.303 × 0.3010) / k = 0.693 / k, dividing the two gives t_99.9% / t_1/2 = 6.909 / 0.693 ≈ 10 ⇒ t_99.9% = 10 × t_1/2."
      }
    ],
    "examWatchOut": "In the integrated first-order formula k = (2.303/t) log([R]₀/[R]), the denominator [R] is the concentration REMAINING at time t—never the amount reacted! If 75% has reacted, [R] = 25% of [R]₀.",
    "pdfUrl": "/revision/cheat-sheets/12/chemistry/chemical-kinetics.pdf"
  }
];
