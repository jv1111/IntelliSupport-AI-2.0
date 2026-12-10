'use client';

import { ToggleButton } from '@intellisupport/ui';

import type { BotManagerSetting } from '@/sample/bot-manager';

interface BotSettingListProps {
  settings: readonly BotManagerSetting[];
  onToggle: (settingId: string, enabled: boolean) => void;
}

export function BotSettingList({ settings, onToggle }: BotSettingListProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {settings.map((setting, index) => (
        <div
          key={setting.id}
          className={[
            'flex items-center justify-between gap-4 px-4 py-3',
            index > 0 ? 'border-t border-border-subtle' : '',
          ].join(' ')}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-text-primary">
              {setting.title}
            </p>
            <p className="mt-1 text-xs leading-4 text-text-secondary">
              {setting.description}
            </p>
          </div>

          <ToggleButton
            aria-label={`${setting.enabled ? 'Disable' : 'Enable'} ${setting.title}`}
            variant="switch"
            isToggled={setting.enabled}
            onToggle={(enabled) => onToggle(setting.id, enabled)}
          />
        </div>
      ))}
    </div>
  );
}
