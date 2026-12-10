export interface BotManagerSetting {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

export interface BotChatReplyProduct {
  id: string;
  name: string;
  provider: string;
  messages: number;
  updatedAt: string;
  imageSrc: string;
}

export const botManagerSettings: BotManagerSetting[] = [
  {
    id: 'ai-support-assistant',
    title: 'AI Support Assistant',
    description:
      'Automatically answers user inquiries using knowledge base articles and product specifications.',
    enabled: true,
  },
  {
    id: 'instant-chat-reply',
    title: 'Instant Chat Reply',
    description:
      'Sends immediate, contextual automated replies when a user initiates contact.',
    enabled: true,
  },
];

export const botChatReplyProducts: BotChatReplyProduct[] = [
  {
    id: 'cloudscale-enterprise-cluster',
    name: 'CloudScale Enterprise Cluster',
    provider: 'Strata Systems',
    messages: 8,
    updatedAt: 'Updated 2 days ago',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    id: 'smart-wi-fi-router',
    name: 'Smart Wi-Fi Router',
    provider: 'IntelliSupport',
    messages: 3,
    updatedAt: 'Updated 5 days ago',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
  {
    id: 'smart-door-lock',
    name: 'Smart Door Lock',
    provider: 'IntelliSupport',
    messages: 2,
    updatedAt: 'Updated 1 week ago',
    imageSrc: '/sample-items/sp_camera.jpg',
  },
];
