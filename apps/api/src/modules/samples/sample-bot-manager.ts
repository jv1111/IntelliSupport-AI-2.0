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

type FollowUpTopics = readonly [string, string, string];

const createNestedFollowUps = (
  topic: string,
): SampleBotReplyFollowUpTemplate[] => [
  {
    prompt: `Where can I find the ${topic} settings?`,
    answer: `Open the product or service management interface and look for the ${topic} options.`,
    nestedFollowUps: [],
  },
  {
    prompt: `What should I check if ${topic} is not working?`,
    answer: `Verify the current ${topic} configuration and check any related status indicators before retrying.`,
    nestedFollowUps: [],
  },
  {
    prompt: `When should I contact support about ${topic}?`,
    answer: `Contact your support team if the ${topic} issue continues after checking the available settings and troubleshooting instructions.`,
    nestedFollowUps: [],
  },
];

const createFollowUp = (
  prompt: string,
  answer: string,
  topic: string,
): SampleBotReplyFollowUpTemplate => ({
  prompt,
  answer,
  nestedFollowUps: createNestedFollowUps(topic),
});

const createMessage = (
  question: string,
  answer: string,
  topics: FollowUpTopics,
): SampleBotReplyMessageTemplate => ({
  question,
  answer,
  followUps: [
    createFollowUp(
      `How do I configure ${topics[0]}?`,
      `Open the ${topics[0]} settings and follow the recommended configuration steps.`,
      topics[0],
    ),
    createFollowUp(
      `How do I troubleshoot ${topics[1]}?`,
      `Check the current ${topics[1]} status, verify the related connections and permissions, and retry the operation.`,
      topics[1],
    ),
    createFollowUp(
      `How do I manage ${topics[2]}?`,
      `Use the available ${topics[2]} management controls to review or update the current configuration.`,
      topics[2],
    ),
  ],
});

export const SAMPLE_BOT_REPLY_CONFIGURATIONS: SampleBotReplyConfigurationTemplate[] =
  [
    {
      productSampleKey: 'sample-smart-wifi-router',
      messages: [
        createMessage(
          'How do I set up my Smart Wi-Fi Router?',
          'Connect your modem to the router WAN port, power on the router, and follow the setup instructions in your router administration page or companion app.',
          [
            'router network connection',
            'Wi-Fi network credentials',
            'router initial configuration',
          ],
        ),
        createMessage(
          'How do I secure my Wi-Fi network?',
          'Review your wireless security settings, configure a strong network password, and use the guest network for visitors when appropriate.',
          [
            'wireless encryption',
            'guest network access',
            'connected device management',
          ],
        ),
        createMessage(
          'How do I troubleshoot slow or unstable Wi-Fi?',
          'Check the router connection, placement, and connected devices. Review the router status and network performance information.',
          [
            'router signal coverage',
            'network performance',
            'router connection status',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-smart-door-lock',
      messages: [
        createMessage(
          'How do I set up my Smart Door Lock?',
          'Install the lock according to its installation guide, insert the required batteries, and follow the companion app instructions to pair and configure the device.',
          ['lock installation', 'mobile app pairing', 'administrator access'],
        ),
        createMessage(
          'How do I manage guest access codes?',
          'Open the lock management app, select your device, and use its guest access section to create and manage access codes.',
          [
            'guest access codes',
            'temporary access schedules',
            'authorized user permissions',
          ],
        ),
        createMessage(
          'Why is my Smart Door Lock keypad not responding?',
          'Check the battery condition, make sure the keypad is clean, and follow the troubleshooting instructions for your lock model.',
          ['keypad response', 'battery status', 'alternative access methods'],
        ),
      ],
    },
    {
      productSampleKey: 'sample-smart-home-camera-4k',
      messages: [
        createMessage(
          'How do I install my Smart Home Camera 4K?',
          'Connect the camera to its power source, establish the required network connection, and follow the companion application instructions to register your device.',
          [
            'camera power and mounting',
            'camera network connection',
            'camera registration',
          ],
        ),
        createMessage(
          'How do I view my camera live feed?',
          'Open the camera application, select your registered camera, and choose the live viewing option.',
          [
            'live video streaming',
            'remote camera access',
            'video quality settings',
          ],
        ),
        createMessage(
          'How do I configure camera recording?',
          'Open the camera settings and configure motion detection, recording preferences, and available storage options.',
          ['motion detection', 'recording storage', 'night vision settings'],
        ),
      ],
    },
    {
      productSampleKey: 'sample-enterprise-storage-array',
      messages: [
        createMessage(
          'How do I connect my Enterprise Storage Array?',
          'Connect the storage array to the required power and network connections, then use its administration interface to configure storage and access settings.',
          [
            'storage array network connection',
            'administrator access',
            'storage pool setup',
          ],
        ),
        createMessage(
          'How do I protect data in my storage array?',
          'Review the available redundancy, backup, and data protection settings in the storage management interface.',
          ['drive health', 'data redundancy', 'backup configuration'],
        ),
        createMessage(
          'How do I expand my storage capacity?',
          'Check the supported expansion options for your storage array and follow the hardware and storage pool expansion instructions.',
          [
            'storage capacity expansion',
            'new drive detection',
            'storage pool status',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-smart-thermostat-pro',
      messages: [
        createMessage(
          'How do I set up my Smart Thermostat Pro?',
          'Install and connect the thermostat according to its installation guide, then complete its network and application setup.',
          [
            'thermostat installation',
            'mobile app pairing',
            'thermostat network connection',
          ],
        ),
        createMessage(
          'How do I configure a temperature schedule?',
          'Open the scheduling section in the thermostat application and configure the desired temperatures for each time period.',
          [
            'temperature schedules',
            'weekday and weekend settings',
            'temporary temperature overrides',
          ],
        ),
        createMessage(
          'Why does my thermostat display an incorrect temperature?',
          'Check the thermostat placement, keep the surrounding area clear, and review any available temperature calibration settings.',
          [
            'temperature sensor placement',
            'temperature calibration',
            'heating and cooling response',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-biometric-access-scanner',
      messages: [
        createMessage(
          'How do I register a user on my Biometric Access Scanner?',
          'Sign in using an authorized administrator account, open user management, and follow the enrollment process to register the required biometric information.',
          [
            'fingerprint enrollment',
            'user registration',
            'biometric scan quality',
          ],
        ),
        createMessage(
          'Why is a registered user being denied access?',
          'Verify the user enrollment status, access permissions, and configured access schedule.',
          [
            'access permissions',
            'user enrollment status',
            'access event history',
          ],
        ),
        createMessage(
          'How do I configure scanner access schedules?',
          'Open the access control settings and assign the appropriate schedule to each user or access group.',
          [
            'access schedules',
            'user group permissions',
            'temporary access restrictions',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-ai-voice-agent',
      messages: [
        createMessage(
          'How do I configure my AI Voice Agent?',
          'Configure your voice agent using its management settings. Set up the call channel, greeting, business information, and routing preferences before testing it.',
          [
            'voice agent call setup',
            'greeting configuration',
            'business information',
          ],
        ),
        createMessage(
          'How do I update the answers provided by my AI Voice Agent?',
          'Review the configured knowledge and response instructions, update the relevant information, and publish the changes.',
          [
            'knowledge base content',
            'automated response behavior',
            'voice agent testing',
          ],
        ),
        createMessage(
          'How do I transfer a caller to a human agent?',
          'Configure the handoff or escalation rules and assign the appropriate destination for human support.',
          [
            'human handoff rules',
            'call routing destinations',
            'after-hours call handling',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-live-chat-widget',
      messages: [
        createMessage(
          'How do I install the Live Chat Widget on my website?',
          'Open your widget configuration, obtain the installation snippet, and add it to the appropriate location in your website according to the installation instructions.',
          [
            'widget installation snippet',
            'website deployment',
            'widget page coverage',
          ],
        ),
        createMessage(
          'Why are agents not receiving new chats?',
          'Check agent availability, chat routing settings, and the configured support queue.',
          [
            'agent availability',
            'chat routing rules',
            'offline visitor handling',
          ],
        ),
        createMessage(
          'How do I customize the Live Chat Widget?',
          'Open the widget appearance settings and configure the available colors, launcher label, greeting, and display preferences.',
          [
            'widget appearance',
            'welcome message settings',
            'business hours availability',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-customer-feedback-hub',
      messages: [
        createMessage(
          'How do I create a customer feedback survey?',
          'Open the feedback management page, create a new survey, add your questions, and configure its availability before sharing it with customers.',
          ['survey creation', 'survey question setup', 'survey publishing'],
        ),
        createMessage(
          'How do I review customer feedback?',
          'Open the feedback dashboard, select the relevant survey, and review its submitted responses and available summary information.',
          ['feedback dashboard', 'response filtering', 'feedback exports'],
        ),
        createMessage(
          'How do I invite customers to submit feedback?',
          'Publish your survey and share its available link or invitation through your preferred customer communication channel.',
          [
            'survey sharing links',
            'customer invitations',
            'response rate tracking',
          ],
        ),
      ],
    },
    {
      productSampleKey: 'sample-managed-network-monitoring',
      messages: [
        createMessage(
          'How do I add a device to Managed Network Monitoring?',
          'Open the monitoring dashboard, register the device using its supported network information, and complete the required monitoring configuration.',
          [
            'device registration',
            'network connectivity',
            'monitoring configuration',
          ],
        ),
        createMessage(
          'How do I configure network monitoring alerts?',
          'Open the alert configuration, choose the monitoring conditions, and assign the notification recipients.',
          ['alert thresholds', 'notification recipients', 'alert history'],
        ),
        createMessage(
          'How do I investigate a network outage?',
          'Open the affected device monitoring details and review its connectivity status, event timeline, and related alerts.',
          [
            'network outage timeline',
            'affected device identification',
            'incident reporting',
          ],
        ),
      ],
    },
  ];
