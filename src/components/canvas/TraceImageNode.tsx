import React, { useEffect, useState } from 'react';
import { Group, Image as KonvaImage, Rect } from 'react-konva';
import { TraceImage } from '../../types/map';

interface TraceImageNodeProps {
  trace: TraceImage;
  onChange: (patch: Partial<TraceImage>) => void;
}

/**
 * Lightweight background reference photo renderer for manual hand-drawn map tracing.
 * Strictly excluded from PNG, PDF, Print, and SVG exports.
 */
export const TraceImageNode: React.FC<TraceImageNodeProps> = React.memo(
  ({ trace, onChange }) => {
    const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);

    useEffect(() => {
      let active = true;
      const img = new Image();
      img.onload = () => {
        if (active) setImageEl(img);
      };
      img.src = trace.dataUrl;
      return () => {
        active = false;
      };
    }, [trace.dataUrl]);

    if (!trace.visible || !imageEl) return null;

    const halfW = trace.width / 2;
    const halfH = trace.height / 2;
    const interactive = !trace.locked;

    return (
      <Group
        x={trace.x}
        y={trace.y}
        scaleX={trace.scale}
        scaleY={trace.scale}
        rotation={trace.rotation}
        draggable={interactive}
        listening={interactive}
        onDragStart={(e) => {
          e.cancelBubble = true;
        }}
        onDragEnd={(e) => {
          e.cancelBubble = true;
          onChange({ x: e.target.x(), y: e.target.y() });
        }}
        onMouseDown={(e) => {
          if (interactive) e.cancelBubble = true;
        }}
        onTouchStart={(e) => {
          if (interactive) e.cancelBubble = true;
        }}
      >
        <KonvaImage
          image={imageEl}
          x={-halfW}
          y={-halfH}
          width={trace.width}
          height={trace.height}
          opacity={trace.opacity}
          perfectDrawEnabled={false}
          listening={interactive}
        />
        {interactive && (
          <Rect
            x={-halfW}
            y={-halfH}
            width={trace.width}
            height={trace.height}
            stroke="#2563eb"
            strokeWidth={2 / Math.max(0.25, trace.scale)}
            dash={[8 / Math.max(0.25, trace.scale), 5 / Math.max(0.25, trace.scale)]}
            fill="rgba(37,99,235,0.03)"
            listening={false}
          />
        )}
      </Group>
    );
  }
);
