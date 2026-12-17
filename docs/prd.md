# BoardPrep: Product Requirements

Version 2.0. Replaces the local-only prototype PRD.

## 1. What it is

BoardPrep is a board exam preparation platform for Class 10 and Class 12 students. Students practise previous-year questions (PYQs), take timed mock tests, see results by topic, and revise with cheat sheets and short videos.

## 2. Users

| User | Needs |
|---|---|
| Student (Class 10 or 12) | Find questions fast, take timed tests, understand mistakes, know what to revise |

## 3. Core decisions

- **Login:** email OTP through Supabase Auth. We do not write our own OTP logic. Mobile-number OTP is out of scope for now (needs a paid SMS provider).
- **Roles:** a user never picks their role at login. The role is stored in the `profiles` table and set by an admin.
- **Data:** a real database (Supabase Postgres) with Row Level Security on every table.
- **Scoring:** done on the server, so students can never read answer keys from the browser.
- **Content:** PYQs only if we have a verified source and permission. Anything else is labelled "sample question".

## 4. Features

1. **Login with email OTP**, logout, and redirect to the dashboard.
2. **Student dashboard:** welcome, continue learning, quick actions, question of the day, recent scores, topics to revise.
3. **Subjects and chapters:** by class, with question counts and filters (year, type).
4. **PYQs:** the original CBSE board papers as PDF files, filtered only by year and subject.
5. **Question of the day.**
6. **Mock tests:** timer, question navigator, mark for review, unanswered indicators, submit with confirmation, auto-submit at zero.
7. **Scoring:** objective questions scored on the server; short answers use a clearly labelled simple matching method (not AI).
8. **Results:** marks, percentage, correct/incorrect/unanswered, per-question review, topic performance, suggested topics.
9. **Revision:** cheat sheets and short videos, filtered by subject and chapter. Not tests.

## 5. Out of scope for now

Payments, video generation, paid AI APIs, mobile-number OTP, school information system integration, live board integration.

## 6. Milestones

1. **M1:** project setup, Supabase project, email OTP login, roles, student dashboard (empty).
2. **M2:** subjects, chapters, sample questions, PYQ browse.
3. **M3:** test engine, server-side scoring, results.
4. **M4:** revision sheets, question of the day, polish, accessibility pass.

## 7. Done means

Login works with real OTP emails, each student sees only their own data (proved by RLS tests), tests score correctly, the UI works on phone and laptop, and the README explains setup.
