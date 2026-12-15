import { InstantChatReplyConfigurationTable } from '@/components/bot-manager/instant-chat-reply-configuration-table';
import { BotManagerHeader } from '@/components/bot-manager/bot-manager-header';
import {
  BotSettingList,
  type BotSettingListItem,
} from '@/components/bot-manager/bot-setting-list';
import {
  deleteBusinessBotReplyConfiguration,
  updateBusinessBotManagerSetting,
} from '@/services/bot-manager/bot-manager-actions';
import {
  getBusinessBotManagerSettings,
  getBusinessBotReplyConfigurations,
} from '@/services/bot-manager/get-bot-manager';
import type { BotManagerSettingKey } from '@/services/bot-manager/types';

const settingDetails: Record<
  BotManagerSettingKey,
  Pick<BotSettingListItem, 'title' | 'description'>
> = {
  AI_SUPPORT_ASSISTANT: {
    title: 'AI Support Assistant',
    description:
      'Automatically answers user inquiries using knowledge base articles and product specifications.',
  },
  INSTANT_CHAT_REPLY: {
    title: 'Instant Chat Reply',
    description:
      'Sends immediate, contextual automated replies when a user initiates contact.',
  },
};

export default async function BotManagerPage() {
  const settings = await getBusinessBotManagerSettings();
  const instantChatReplyEnabled = settings.some(
    (setting) => setting.key === 'INSTANT_CHAT_REPLY' && setting.enabled,
  );
  const configurations = instantChatReplyEnabled
    ? await getBusinessBotReplyConfigurations()
    : [];

  const settingItems: BotSettingListItem[] = settings.map((setting) => ({
    key: setting.key,
    enabled: setting.enabled,
    ...settingDetails[setting.key],
  }));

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
              settings={settingItems}
              onToggle={updateBusinessBotManagerSetting}
            />
          </div>
        </section>

        <div className="mt-6">
          {instantChatReplyEnabled ? (
            <InstantChatReplyConfigurationTable
              products={configurations}
              onDelete={deleteBusinessBotReplyConfiguration}
            />
          ) : (
            <p className="text-sm text-text-secondary">
              Enable Instant Chat Reply to manage automated product replies.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
