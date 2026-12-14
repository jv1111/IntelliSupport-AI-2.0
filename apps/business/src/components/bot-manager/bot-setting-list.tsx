'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { ToggleButton } from '@intellisupport/ui';

import type {
  BusinessBotManagerSetting,
  BotManagerSettingKey,
} from '@/services/bot-manager/types';

export interface BotSettingListItem {
  key: BotManagerSettingKey;
  title: string;
  description: string;
  enabled: boolean;
}

interface BotSettingListProps {
  settings: readonly BotSettingListItem[];
  onToggle: (
    key: BotManagerSettingKey,
    enabled: boolean,
  ) => Promise<
    | { success: true; setting: BusinessBotManagerSetting }
    | { success: false; message: string }
  >;
}

export function BotSettingList({ settings, onToggle }: BotSettingListProps) {
  const router = useRouter();
  const [error, setError] = useState('');

  const handleToggle = async (key: BotManagerSettingKey, enabled: boolean) => {
    setError('');

    try {
      const result = await onToggle(key, enabled);

      if (result.success === false) {
        setError(result.message);
        return;
      }

      router.refresh();
    } catch {
      setError('Unable to update the bot setting. Please try again.');
    }
  };

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-feedback-danger-strong">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        {settings.map((setting, index) => (
          <div
            key={setting.key}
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
              onToggle={(enabled) => handleToggle(setting.key, enabled)}
            />
          </div>
        ))}
      </div>
    </>
  );
}
