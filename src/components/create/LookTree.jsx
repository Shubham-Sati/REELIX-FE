import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Badge, LoopVideo } from "@/components/ui";
import { LOOKS, STYLE_NOTES } from "@/data/looks";
import { EMPTY_PATH, completePath } from "@/services/treeService";
import cn from "@/utils/cn";
import "./create.css";

function Preview({ look, live }) {
  const p = look.preview;
  return (
    <div className={cn("tree-preview", live && "is-live")} title={p?.title}>
      {p?.kind === "video" && <LoopVideo src={p.url} poster={p.poster} />}
      {p?.kind === "image" && <img src={p.url} alt="" loading="lazy" />}
      {!p && <span className="tree-preview__none">{look.planned ? "planned next" : "no sample yet"}</span>}
    </div>
  );
}

/**
 * The look tree, same shape as the picture in the REELIX README: root -> style -> 2D / 3D / Diagrams -> look, with a looping sample
 * under every look. Everything starts faded and grey. The chosen path gets its colour and its branches light up; the sample
 * turns to full colour when the path reaches a look.
 * styles: from /api/create-options. value: { style, dim, look }. Without onChange the tree is display-only (Home page demo).
 */
export default function LookTree({ styles, rootLabel, rootNote, value = EMPTY_PATH, onChange }) {
  const box = useRef(null);
  const [geo, setGeo] = useState({ w: 0, h: 0, at: {} });
  const Node = onChange ? "button" : "div";
  const pick = (next) => onChange?.(completePath(styles, next));

  // the tree as lines: [from, to, lit]
  const edges = useMemo(() => {
    const list = [];
    for (const s of styles) {
      list.push(["root", `s:${s.id}`, value.style === s.id]);
      for (const d of s.dims) {
        const dimOn = value.style === s.id && value.dim === d.id;
        list.push([`s:${s.id}`, `d:${s.id}:${d.id}`, dimOn]);
        for (const l of d.looks) list.push([`d:${s.id}:${d.id}`, `l:${s.id}:${d.id}:${l.id}`, dimOn && value.look === l.id]);
      }
    }
    return list;
  }, [styles, value]);

  // measure where every box is, so the lines can be drawn between them
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const at = {};
      el.querySelectorAll("[data-node]").forEach((node) => {
        const r = node.getBoundingClientRect();
        at[node.dataset.node] = { x: r.left - base.left + r.width / 2, top: r.top - base.top, bottom: r.bottom - base.top };
      });
      setGeo({ w: base.width, h: base.height, at });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [styles]);

  // a look picked before the tree opened (a channel's own look) can be past the right edge: bring it into view
  const ready = geo.w > 0;
  useLayoutEffect(() => {
    const sc = box.current?.parentElement, on = ready && value.look && box.current.querySelector(".tree__node--look.is-on");
    if (sc && on) { const r = on.getBoundingClientRect(), b = sc.getBoundingClientRect(); if (r.left < b.left || r.right > b.right) sc.scrollLeft += r.left + r.width / 2 - b.left - b.width / 2; }
  }, [ready, value.look, value.style]);

  const line = ([from, to]) => {
    const a = geo.at[from];
    const b = geo.at[to];
    if (!a || !b) return null;
    const mid = (a.bottom + b.top) / 2;
    return `M ${a.x} ${a.bottom} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.top}`;
  };

  return (
    <div className="tree-scroll">
      <div className={cn("tree", value.style && "has-choice")} ref={box}>
        <svg className="tree__lines" width={geo.w} height={geo.h} aria-hidden="true">
          {edges.filter((e) => !e[2]).map((e) => line(e) && <path key={e[1]} className="tree__line" d={line(e)} />)}
          {edges.filter((e) => e[2]).map((e) => line(e) && <path key={e[1]} className="tree__line is-on" d={line(e)} />)}
          {edges.filter((e) => e[2]).map((e) => line(e) && <path key={`${e[1]}-flow`} className="tree__flow" d={line(e)} />)}
        </svg>

        <div className="tree__sub">
          <div className="tree__node tree__node--root is-on" data-node="root">
            <strong>{rootLabel}</strong>
            {rootNote && <span>{rootNote}</span>}
          </div>
          <div className="tree__kids tree__kids--styles">
            {styles.map((s) => {
              const styleOn = value.style === s.id;
              return (
                <div key={s.id} className="tree__sub">
                  <Node className={cn("tree__node tree__node--style", styleOn && "is-on")} data-node={`s:${s.id}`} {...(onChange ? { type: "button", "aria-pressed": styleOn, onClick: () => pick({ style: s.id, dim: styleOn ? value.dim : null, look: styleOn ? value.look : null }) } : {})}>
                    <strong>{s.label}</strong>
                    <span>{STYLE_NOTES[s.id] || ""}</span>
                  </Node>
                  <div className="tree__kids tree__kids--dims">
                    {s.dims.map((d) => {
                      const dimOn = styleOn && value.dim === d.id;
                      const planned = d.looks.every((l) => l.planned);
                      return (
                        <div key={d.id} className="tree__sub">
                          <Node className={cn("tree__node tree__node--dim", dimOn && "is-on", planned && "is-planned")} data-node={`d:${s.id}:${d.id}`} title={d.hint}
                            {...(onChange ? { type: "button", disabled: planned, "aria-pressed": dimOn, onClick: () => pick({ style: s.id, dim: d.id, look: dimOn ? value.look : null }) } : {})}>
                            <strong>{d.label}</strong>
                          </Node>
                          <div className="tree__kids tree__kids--looks">
                            {d.looks.map((l) => {
                              const lookOn = dimOn && value.look === l.id;
                              return (
                                <div key={l.id} className="tree__sub tree__leaf">
                                  <Node className={cn("tree__node tree__node--look", lookOn && "is-on", l.planned && "is-planned")} data-node={`l:${s.id}:${d.id}:${l.id}`} title={l.hint}
                                    {...(onChange ? { type: "button", disabled: l.planned, "aria-pressed": lookOn, onClick: () => pick({ style: s.id, dim: d.id, look: l.id }) } : {})}>
                                    <strong>{LOOKS[l.id]?.name || l.label}</strong>
                                    {l.planned ? <Badge tone="warning">planned</Badge> : l.best ? <Badge tone="primary">recommended</Badge> : null}
                                  </Node>
                                  <Preview look={l} live={lookOn} />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
