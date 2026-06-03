import { questionTextToDisplayHtml } from "@/lib/question-text-html";

type Props = {
  text: string;
  className?: string;
};

/** Renders question text with optional bold / italic / underline (sanitized HTML). */
export function QuestionTextContent({ text, className }: Props) {
  const html = questionTextToDisplayHtml(text);
  if (!html) return null;
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
