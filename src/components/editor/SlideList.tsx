"use client";

import dynamic from "next/dynamic";
import { useId } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { LANGUAGES } from "@/remotion/i18n";
import type { Template } from "@/remotion/schema";
import { SLIDE_DEFS, type Project, type Slide } from "@/remotion/slides";

const SlideThumb = dynamic(() => import("./SlideThumb"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full bg-stone-200" />,
});

type Props = {
  template: Template;
  project: Project;
  activeId: string | null;
  onSelect: (id: string) => void;
  /** Move a slide to a new position (0-based). */
  onMove: (id: string, to: number) => void;
  /** "Slide" for videos, "Page" for PDFs. */
  noun?: string;
};

function SlideRow({
  slide,
  index,
  count,
  template,
  project,
  active,
  onSelect,
  onMove,
  noun,
}: {
  slide: Slide;
  index: number;
  count: number;
  template: Template;
  project: Project;
  active: boolean;
  onSelect: () => void;
  onMove: (to: number) => void;
  noun: string;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: slide.id });
  const lang = LANGUAGES[project.language];
  const subtitle = slide.type === "event" ? lang.events[slide.eventType] : SLIDE_DEFS[slide.type].description;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group relative flex items-center gap-2 rounded-xl p-1.5 pr-2 transition-colors ${
        active ? "bg-white shadow-sm ring-2 ring-[#9b2335]" : "hover:bg-white/70"
      } ${isDragging ? "z-10 bg-white shadow-lg ring-2 ring-stone-300" : ""}`}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className="flex h-full cursor-grab touch-none items-center self-stretch rounded px-0.5 text-stone-400 hover:text-stone-700 active:cursor-grabbing"
        aria-label={`Drag to reorder ${noun.toLowerCase()} ${index + 1}`}
      >
        <GripVertical className="size-4" />
      </button>
      <button onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-current={active ? "step" : undefined}>
        <div className="w-11 shrink-0 overflow-hidden rounded-md ring-1 ring-black/10">
          <SlideThumb template={template} project={project} slide={slide} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-stone-500 tabular-nums">
            {noun} {index + 1}
          </p>
          <p className="truncate text-sm font-medium text-stone-900">{SLIDE_DEFS[slide.type].label}</p>
          <p className="truncate text-xs text-stone-600">{subtitle}</p>
        </div>
      </button>
      {/* Arrows: reorder without dragging */}
      <div className={`flex flex-col transition-opacity ${active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`}>
        <button
          type="button"
          onClick={() => onMove(index - 1)}
          disabled={index === 0}
          aria-label={`Move ${noun.toLowerCase()} ${index + 1} up`}
          className="rounded p-0.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-30"
        >
          <ChevronUp className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => onMove(index + 1)}
          disabled={index === count - 1}
          aria-label={`Move ${noun.toLowerCase()} ${index + 1} down`}
          className="rounded p-0.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-30"
        >
          <ChevronDown className="size-4" />
        </button>
      </div>
    </li>
  );
}

/** The invite's slides as a filmstrip; drag the handle (or use the keyboard) to reorder. */
export function SlideList({ template, project, activeId, onSelect, onMove, noun = "Slide" }: Props) {
  const dndId = useId(); // stable id, so server and client markup match
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    onMove(String(active.id), project.slides.findIndex((s) => s.id === over.id));
  };

  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={project.slides.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <ol className="flex flex-col gap-1.5">
          {project.slides.map((s, i) => (
            <SlideRow
              key={s.id}
              slide={s}
              index={i}
              count={project.slides.length}
              template={template}
              project={project}
              active={s.id === activeId}
              onSelect={() => onSelect(s.id)}
              onMove={(to) => onMove(s.id, to)}
              noun={noun}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}
