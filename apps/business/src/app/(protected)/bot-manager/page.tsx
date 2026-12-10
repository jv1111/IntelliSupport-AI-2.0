'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { BotChatReplyTable } from '@/components/bot-manager/bot-chat-reply-table';
import { BotManagerHeader } from '@/components/bot-manager/bot-manager-header';
import { BotSettingList } from '@/components/bot-manager/bot-setting-list';
import { botChatReplyProducts, botManagerSettings } from '@/sample/bot-manager';

export default function BotManagerPage() {
  const router = useRouter();

  const [settings, setSettings] = useState(botManagerSettings);

  const handleSettingToggle = (settingId: string, enabled: boolean) => {
    setSettings((current) =>
      current.map((setting) =>
        setting.id === settingId ? { ...setting, enabled } : setting,
      ),
    );
  };

  const handleAddChatReply = () => {
    router.push('/bot-manager/new');
  };

  const handleEditChatReply = () => {};

  const handleDeleteChatReply = () => {};

  return (
    <div className="flex h-full flex-col">
      <BotManagerHeader />

      <main className="min-h-0 flex-1 overflow-y-auto bg-surface-subtle/40 px-6 py-5">
        <section aria-labelledby="bot-manager-heading">
          <h1
            id="bot-manager-heading"
            className="text-lg font-semibold text-text-primary"
          >
            Bot Manager
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Configure automated support replies and assistant behavior across
            your products and services.
          </p>

          <div className="mt-5">
            <BotSettingList
              settings={settings}
              onToggle={handleSettingToggle}
            />
          </div>
        </section>

        <div className="mt-6">
          <BotChatReplyTable
            products={botChatReplyProducts}
            onAdd={handleAddChatReply}
            onEdit={handleEditChatReply}
            onDelete={handleDeleteChatReply}
          />
        </div>
      </main>
    </div>
  );
}
