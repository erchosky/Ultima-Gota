import type { ReactNode } from "react";
export function StepPanel({
  id,
  title,
  summary,
  open,
  enabled = true,
  onOpen,
  children,
  feedback,
}: {
  id: string;
  title: string;
  summary: string;
  open: boolean;
  enabled?: boolean;
  onOpen: () => void;
  children: ReactNode;
  feedback?: ReactNode;
}) {
  return (
    <section
      className={"panel case-step " + (open ? "active-step" : "")}
      id={id}
    >
      <h2>
        <button
          className="step-toggle"
          type="button"
          aria-expanded={open}
          aria-controls={id + "-body"}
          disabled={!enabled}
          onClick={onOpen}
        >
          {title}
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      </h2>
      {!open && <p className="muted step-summary">{summary}</p>}
      <div id={id + "-body"} hidden={!open}>
        {children}
      </div>
      {feedback}
    </section>
  );
}
