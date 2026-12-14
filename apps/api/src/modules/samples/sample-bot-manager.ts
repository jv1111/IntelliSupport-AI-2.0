export interface SampleBotReplyFollowUpTemplate {
  prompt: string;
  answer: string;
  nestedFollowUps: SampleBotReplyFollowUpTemplate[];
}

export interface SampleBotReplyMessageTemplate {
  question: string;
  answer: string;
  followUps: SampleBotReplyFollowUpTemplate[];
}

export interface SampleBotReplyConfigurationTemplate {
  productSampleKey: string;
  messages: SampleBotReplyMessageTemplate[];
}

const SAMPLE_ORDER_REPLY: SampleBotReplyMessageTemplate = {
  question: 'Where is my order?',
  answer: 'Use your tracking number to check the order status on our portal.',
  followUps: [
    {
      prompt: "I don't have a tracking number",
      answer:
        'Please provide your order number or email associated with the purchase.',
      nestedFollowUps: [],
    },
  ],
};

export const SAMPLE_BOT_REPLY_CONFIGURATIONS: SampleBotReplyConfigurationTemplate[] =
  [
    {
      productSampleKey: 'sample-smart-wifi-router',
      messages: [SAMPLE_ORDER_REPLY],
    },
    {
      productSampleKey: 'sample-smart-door-lock',
      messages: [SAMPLE_ORDER_REPLY],
    },
  ];
