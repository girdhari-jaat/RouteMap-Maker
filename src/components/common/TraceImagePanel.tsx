import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Move,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { getPageLayout } from '../../constants/template';
import { useEditorStore } from '../../store/useEditorStore';
import { compressTraceImage } from '../../utils/traceImage';

interface TraceImagePanelProps {
  compact?: boolean;
}

export const TraceImagePanel: React.FC<TraceImagePanelProps> = ({ compact = false }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  const project = useEditorStore((s) => s.project);
  const setTraceImage = useEditorStore((s) => s.setTraceImage);
  const updateTraceImage = useEditorStore((s) => s.updateTraceImage);
  const showToast = useEditorStore((s) => s.showToast);

  const activePage =
    project.pages.find((p) => p.id === project.activePageId) || project.pages[0];
  const trace = activePage.traceImage;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast('Image is too large (max 25 MB)');
      return;
    }
    setLoading(true);
    try {
      const compressed = await compressTraceImage(file, activePage.orientation);
      setTraceImage(compressed);
      showToast('Trace image loaded (hidden on export)');
    } catch {
      showToast('Could not load image');
    } finally {
      setLoading(false);
    }
  };

  const resetTransform = () => {
    const drawArea = getPageLayout(activePage.orientation).drawArea;
    updateTraceImage({
      x: drawArea.x + drawArea.width / 2,
      y: drawArea.y + drawArea.height / 2,
      scale: 1,
      rotation: 0,
    });
  };

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-2 px-1'}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        disabled={loading}
        onClick={() => fileRef.current?.click()}
        className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors"
      >
        <ImagePlus className="w-3.5 h-3.5" />
        <span>{loading ? 'Loading...' : trace ? 'Change Image' : 'Import Photo / Image'}</span>
      </button>

      {trace ? (
        <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-md p-2 text-[11px] text-slate-700">
          {/* Show/Hide + Lock/Move + Delete */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => updateTraceImage({ visible: !trace.visible })}
              className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                trace.visible
                  ? 'bg-white border-slate-300 text-slate-800'
                  : 'bg-slate-200 border-slate-300 text-slate-500'
              }`}
              title={trace.visible ? 'Hide trace image' : 'Show trace image'}
            >
              {trace.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{trace.visible ? 'Shown' : 'Hidden'}</span>
            </button>

            <button
              type="button"
              onClick={() => updateTraceImage({ locked: !trace.locked })}
              className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[10.5px] font-semibold cursor-pointer ${
                !trace.locked
                  ? 'bg-blue-50 border-blue-500 text-blue-700'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
              title={trace.locked ? 'Unlock to drag & align' : 'Lock image for tracing'}
            >
              {trace.locked ? <Lock className="w-3.5 h-3.5" /> : <Move className="w-3.5 h-3.5" />}
              <span>{trace.locked ? 'Locked' : 'Move'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTraceImage(undefined);
                showToast('Trace image removed');
              }}
              className="flex items-center justify-center gap-1 py-1.5 rounded border border-red-200 bg-white hover:bg-red-50 text-red-600 text-[10.5px] font-semibold cursor-pointer"
              title="Remove trace image"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          {!trace.locked && (
            <p className="text-[10px] text-blue-700 bg-blue-50 border border-blue-100 rounded px-2 py-1 leading-tight">
              Drag the image on the map to align it, then tap <strong>Move</strong> to lock.
            </p>
          )}

          {/* Opacity slider */}
          <label className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-600">
              <span>Opacity</span>
              <span className="font-mono tabular-nums">{Math.round(trace.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={trace.opacity}
              onChange={(e) => updateTraceImage({ opacity: Number(e.target.value) })}
              className="w-full accent-blue-700"
            />
          </label>

          {/* Scale / Size slider */}
          <label className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-600">
              <span>Scale</span>
              <span className="font-mono tabular-nums">{Math.round(trace.scale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={3}
              step={0.05}
              value={trace.scale}
              onChange={(e) => updateTraceImage({ scale: Number(e.target.value) })}
              className="w-full accent-blue-700"
            />
          </label>

          {/* Rotate controls */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-600">
              <span>Rotate</span>
              <span className="font-mono tabular-nums">{Math.round(trace.rotation)}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={trace.rotation}
              onChange={(e) => updateTraceImage({ rotation: Number(e.target.value) })}
              className="w-full accent-blue-700"
            />
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => updateTraceImage({ rotation: trace.rotation - 90 })}
                className="flex items-center justify-center gap-0.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> -90°
              </button>
              <button
                type="button"
                onClick={resetTransform}
                className="py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-medium cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => updateTraceImage({ rotation: trace.rotation + 90 })}
                className="flex items-center justify-center gap-0.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-medium cursor-pointer"
              >
                <RotateCw className="w-3 h-3" /> +90°
              </button>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 leading-tight">
            Hidden automatically in PNG, PDF, Print, and SVG exports.
          </p>
        </div>
      ) : (
        <p className="text-[10px] text-slate-500 leading-snug">
          Upload a hand-drawn map photo to trace roads &amp; houses over it. It stays hidden on export.
        </p>
      )}
    </div>
  );
};
