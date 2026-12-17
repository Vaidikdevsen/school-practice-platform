import Icon from "@/components/Icon";
import type { TutorFlag } from "@/lib/tutor";

/* A small banner above a student's AI answer when the question was far from their studies or not okay to answer. */
export default function AnswerFlag({ flag }: { flag?: TutorFlag }) {
  if (!flag) return null;
  const unsafe = flag === "unsafe";
  return (
    <div className={`ai-flag ${unsafe ? "unsafe" : "off"}`} role="note">
      <Icon name={unsafe ? "danger" : "flame"} size={14} />
      <span>{unsafe ? "Flagged: not okay to answer" : "Outside your studies: answered briefly"}</span>
    </div>
  );
}
