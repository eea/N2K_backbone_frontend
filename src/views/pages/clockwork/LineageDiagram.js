import React, { useMemo } from 'react';

function parseCodes(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function Wrapper({ children }) {
  return (
    <div className="lineage-diagram--container">
      {children}
    </div>
  );
}

function ReferenceChip({ x, y, w, h, label }) {
  return (
    <g className="lineage-diagram--chip reference" transform={`translate(${x}, ${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="6" />
      <text x="0" y="5" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function SubmissionChip({ x, y, w, h, label }) {
  return (
    <g className="lineage-diagram--chip submission" transform={`translate(${x}, ${y})`}>
      <rect x={-w / 2 - 8} y={-h / 2 - 4} width={w + 16} height={h + 8} rx="6" />
      <text x="0" y="6" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function DeletedChip({ x, y, w, h }) {
  return (
    <g className="lineage-diagram--chip deleted" transform={`translate(${x}, ${y})`}>
      <rect
        x={-w / 2 - 8}
        y={-h / 2 - 4}
        width={w + 16}
        height={h + 8}
        rx="6"
        fill="none"
        strokeDasharray="4 4"
      />
    </g>
  );
}

export function MergeDiagram({lineage}) {
  const sources = useMemo(() => parseCodes(lineage.Reference), [lineage.Reference]);
  const target = (lineage.Submission || '').trim();

  const rowHeight = 58;
  const topPad = 72;
  const bottomPad = 64;
  const width = 680;
  const count = Math.max(sources.length, 1);
  const height = topPad + rowHeight * (count - 1) + bottomPad;

  const sourceX = 132;
  const targetX = width - 150;
  const targetY = topPad + (rowHeight * (count - 1)) / 2;
  const chipW = 132;
  const chipH = 38;
  const dividerX = sourceX + (targetX - sourceX) * 0.58;

  return (
    <Wrapper>
      <div className="lineage-diagram--header">Merge</div>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{ width: `${width}px`, height: `${height}px`}}>
        <defs>
          <marker id="n2k-arrow-merge" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path className="lineage-diagram--arrow" d="M0,0 L8,4 L0,8 z" />
          </marker>
        </defs>

        {sources.map((code, i) => {
          const y = topPad + rowHeight * i;
          const path = `M ${sourceX + chipW / 2} ${y} C ${dividerX} ${y}, ${dividerX} ${targetY}, ${targetX - chipW / 2 - 10} ${targetY}`;
          return (
            <path
                className="lineage-diagram--line"
                key={code + i}
                d={path}
                markerEnd={i === sources.length - 1 ? 'url(#n2k-arrow-merge)' : undefined}
            />
          );
        })}

        {sources.map((code, i) => (
          <ReferenceChip key={code} x={sourceX} y={topPad + rowHeight * i} w={chipW} h={chipH} label={code} />
        ))}

        <SubmissionChip x={targetX} y={targetY} w={chipW} h={chipH} label={target} />
      </svg>
    </Wrapper>
  );
}

export function SplitDiagram({lineage}) {
  const source = (lineage.Reference || '').trim();
  const targets = useMemo(() => parseCodes(lineage.Submission), [lineage.Submission]);

  const rowHeight = 58;
  const topPad = 72;
  const bottomPad = 64;
  const width = 680;
  const count = Math.max(targets.length, 1);
  const height = topPad + rowHeight * (count - 1) + bottomPad;

  const sourceX = 132;
  const targetX = width - 150;
  const sourceY = topPad + (rowHeight * (count - 1)) / 2;
  const chipW = 132;
  const chipH = 38;
  const dividerX = sourceX + (targetX - sourceX) * 0.58;

  return (
    <Wrapper>
      <div className="lineage-diagram--header">Split</div>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{ width: `${width}px`, height: `${height}px`}}>
        <defs>
          <marker id="n2k-arrow-split" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path className="lineage-diagram--arrow" d="M0,0 L8,4 L0,8 z" />
          </marker>
        </defs>

        {targets.map((code, i) => {
          const y = topPad + rowHeight * i;
          const path = `M ${sourceX + chipW / 2 + 8} ${sourceY} C ${dividerX} ${sourceY}, ${dividerX} ${y}, ${targetX - chipW / 2 - 10} ${y}`;
          return (
            <path className="lineage-diagram--line" key={code + i} d={path} markerEnd="url(#n2k-arrow-split)" />
          );
        })}

        <ReferenceChip x={sourceX} y={sourceY} w={chipW} h={chipH} label={source} />

        {targets.map((code, i) => (
          <SubmissionChip key={code} x={targetX} y={topPad + rowHeight * i} w={chipW} h={chipH} label={code} />
        ))}
      </svg>
    </Wrapper>
  );
}

export function RecodeDiagram({lineage}) {
  const source = (lineage.Reference || '').trim();
  const target = (lineage.Submission || '').trim();

  const width = 680;
  const topPad = 72;
  const bottomPad = 64;
  const height = topPad + bottomPad;

  const sourceX = 132;
  const targetX = width - 150;
  const rowY = topPad;
  const chipW = 132;
  const chipH = 38;
  const dividerX = sourceX + (targetX - sourceX) * 0.58;

  return (
    <Wrapper>
      <div className="lineage-diagram--header">Recode</div>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{ width: `${width}px`, height: `${height}px`}}>
        <defs>
          <marker id="n2k-arrow-recode" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path className="lineage-diagram--arrow" d="M0,0 L8,4 L0,8 z" />
          </marker>
        </defs>

        <path
            d={`M ${sourceX + chipW / 2} ${rowY} C ${dividerX} ${rowY}, ${dividerX} ${rowY}, ${targetX - chipW / 2 - 10} ${rowY}`}
            className="lineage-diagram--line"
            markerEnd="url(#n2k-arrow-recode)"
        />

        <ReferenceChip x={sourceX} y={rowY} w={chipW} h={chipH} label={source} />
        <SubmissionChip x={targetX} y={rowY} w={chipW} h={chipH} label={target} />
      </svg>
    </Wrapper>
  );
}

export function CreationDiagram({lineage}) {
  const target = (lineage.Submission || '').trim();

  const width = 680;
  const topPad = 72;
  const bottomPad = 64;
  const height = topPad + bottomPad;

  const centerX = width / 2;
  const rowY = topPad;
  const chipW = 132;
  const chipH = 38;

  return (
    <Wrapper>
      <div className="lineage-diagram--header">Creation</div>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{ width: `${width}px`, height: `${height}px`}}>
        <SubmissionChip x={centerX} y={rowY} w={chipW} h={chipH} label={target} />
      </svg>
    </Wrapper>
  );
}

export function DeletionDiagram({lineage}) {
  const source = (lineage.Reference || '').trim();

  const width = 680;
  const topPad = 72;
  const bottomPad = 64;
  const height = topPad + bottomPad;

  const sourceX = 132;
  const targetX = width - 150;
  const rowY = topPad;
  const chipW = 132;
  const chipH = 38;
  const dividerX = sourceX + (targetX - sourceX) * 0.58;

  return (
    <Wrapper>
      <div className="lineage-diagram--header">Deletion</div>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} style={{ width: `${width}px`, height: `${height}px`}}>
        <defs>
          <marker id="n2k-arrow-deletion" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path className="lineage-diagram--arrow" d="M0,0 L8,4 L0,8 z" />
          </marker>
        </defs>

        <path
            d={`M ${sourceX + chipW / 2} ${rowY} C ${dividerX} ${rowY}, ${dividerX} ${rowY}, ${targetX - chipW / 2 - 10} ${rowY}`}
            className="lineage-diagram--line deleted"
            markerEnd="url(#n2k-arrow-deletion)"
        />

        <ReferenceChip x={sourceX} y={rowY} w={chipW} h={chipH} label={source} />
        <DeletedChip x={targetX} y={rowY} w={chipW} h={chipH} />
      </svg>
    </Wrapper>
  );
}

export default function LineageDiagram({ type, lineage }) {
  if (!lineage) return null;
  switch (type) {
    case 'Merge':
      return <MergeDiagram lineage={lineage} />;
    case 'Split':
      return <SplitDiagram lineage={lineage} />;
    case 'Recode':
      return <RecodeDiagram lineage={lineage} />;
    case 'Creation':
      return <CreationDiagram lineage={lineage} />;
    case 'Deletion':
      return <DeletionDiagram lineage={lineage} />;
    default:
      return null;
  }
}
