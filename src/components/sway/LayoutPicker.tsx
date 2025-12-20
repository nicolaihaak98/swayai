/**
 * Layout Picker Component
 *
 * Left panel showing available grid layout templates.
 * User can click to change the current preset's region layout.
 */

import { useMemo } from 'react';
import clsx from 'clsx';
import { LAYOUT_TEMPLATES } from '../../domain/sway-types';
import type { LayoutTemplate } from '../../domain/sway-types';
import { useSwayStore, useCurrentLayout } from '../../stores/swayStore';

interface LayoutPickerProps {
  className?: string;
}

export function LayoutPicker({ className }: LayoutPickerProps) {
  const currentLayout = useCurrentLayout();
  const updatePresetLayout = useSwayStore((state) => state.updatePresetLayout);

  // Get current layout ID
  const currentLayoutId = useMemo(() => {
    if (!currentLayout) return null;
    const [cols, rows] = currentLayout.dimensions;
    return `${cols}x${rows}`;
  }, [currentLayout]);

  return (
    <div className={clsx('bg-gray-800 rounded-lg', className)}>
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-medium text-gray-100">Layouts</h2>
      </div>

      <div className="p-3 grid grid-cols-2 gap-2 max-h-[calc(100vh-200px)] overflow-y-auto">
        {LAYOUT_TEMPLATES.map((template) => (
          <LayoutTemplateButton
            key={template.id}
            template={template}
            isSelected={template.id === currentLayoutId}
            onClick={() => updatePresetLayout(template)}
          />
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Layout Template Button
// ============================================================================

interface LayoutTemplateButtonProps {
  template: LayoutTemplate;
  isSelected: boolean;
  onClick: () => void;
}

function LayoutTemplateButton({ template, isSelected, onClick }: LayoutTemplateButtonProps) {
  const [cols, rows] = template.dimensions;

  return (
    <button
      className={clsx(
        'aspect-square rounded-lg p-2 transition-all',
        'hover:bg-gray-700',
        isSelected
          ? 'bg-gray-700 ring-2 ring-primary-500'
          : 'bg-gray-900'
      )}
      onClick={onClick}
      title={`${template.name} (${cols}x${rows})`}
    >
      {/* Grid preview */}
      <div
        className="w-full h-full grid gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
        }}
      >
        {Array.from({ length: template.regions }).map((_, i) => (
          <div
            key={i}
            className={clsx(
              'rounded-sm',
              isSelected ? 'bg-primary-600' : 'bg-gray-600'
            )}
          />
        ))}
      </div>
    </button>
  );
}
