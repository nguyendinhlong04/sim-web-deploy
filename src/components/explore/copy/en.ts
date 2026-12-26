import type { ExploreCopy } from './types';

// Bản tiếng Anh (23/12/2026) — viết từ bản tiếng Việt chủ dự án đã duyệt, chờ người bản ngữ rà. Tên bộ phận theo Hướng dẫn sử dụng của máy.
export const en: ExploreCopy = {
  scenes: {
    'l13-hero': {
      title: '5G for the whole home. Just plug it in.',
      body: 'Speed Wi‑Fi HOME 5G L13 brings 5G internet into your home with a single SIM card. No cables to run, no drilling, no installer to wait for.',
    },
    'l13-plug': {
      title: 'Green light, good to go',
      body: 'Plug it in, wait for the STATUS light to turn green, then join the WiFi. That’s the whole setup.',
    },
    'l13-5g': {
      title: '5G speeds of up\u00a0to 4.2 Gbps',
      body: 'On au’s 5G network, downloads reach up to 4.2 Gbps and uploads up to 286 Mbps. Fast enough for the whole family to stream movies, study online and video call loved ones back home, all at once.',
    },
    'l13-signal': {
      title: 'The right spot, the strongest signal',
      body: 'Move the router closer to a window. When the SIGNAL light turns green, you’ve found a good spot. The ZTELink JP app also helps you find the best reception in your home.',
    },
    'l13-lan': {
      title: '2.5 Gbps LAN for what needs it most',
      body: 'Connect your computer, TV or game console directly by cable. The second port reaches 1 Gbps, and both work at the same time.',
    },
    'l13-size': {
      title: 'Fits in just 10 × 10 cm',
      body: 'It stands 20.7 cm tall, weighs 635 g and comes in a clean white that suits any room. When you move, take it with you and plug it back in.',
    },
    'l13-close': { title: 'Convenient in every detail' },
    'l13-32': {
      title: '32 WiFi devices at once',
      body: 'WiFi 6 is about 1.4 times as fast as WiFi 5 and covers both the 2.4 GHz and 5 GHz bands. Every phone, laptop, TV and camera at home shares one network.',
    },
    'l13-month': {
      title: 'High-speed data, unlimited',
      body: 'Movies all evening, classes all day, cameras running all week. The last day of the month feels just like the first.',
    },
    'l13-trial': {
      title: '3-day free trial',
      days: [
        { name: 'Day 1', text: 'Plug it in, join the WiFi and feel the speed of 5G in your own home.' },
        { name: 'Day 2', text: 'The whole family streams, studies and plays on one network.' },
        {
          name: 'Day 3',
          text: 'Love it? Keep it. If not, SKY MOBILE refunds 100% of the device price.',
        },
      ],
    },
    'l13-care': {
      title: '12-month warranty',
      body: 'If the device is faulty in the first month, we replace it one for one. Need help? Message us in the chat on this site and the SKY MOBILE team will answer in English.',
    },
    'l13-price': { title: '' },
    'dock-hero': {
      title: 'The whole family’s WiFi, in your pocket',
      body: 'On its cradle, Speed Wi‑Fi DOCK 5G 01 is your home WiFi. Lift it off and it’s WiFi to go. One device for home and for the road.',
    },
    'dock-lift': {
      title: 'Just 198 g and 15.4 mm thin',
      body: 'About the size of a phone, it slips into a pocket or a bag. Lift it off the cradle and you’re ready to go.',
    },
    'dock-close': { title: 'Convenient in every detail' },
    'dock-qr': {
      title: 'Scan the code and you’re online',
      body: 'Open the QR code on the screen and point a phone camera at it. Friends and coworkers join the WiFi with a single scan.',
    },
    'dock-5g': {
      title: 'Take 5G with you, up to 3.5 Gbps',
      body: 'On au’s 5G network, downloads reach up to 3.5 Gbps and uploads up to 286 Mbps. Work at a café, watch videos on the train, video call home, all on one fast connection.',
    },
    'dock-48': {
      title: '48 WiFi devices at once',
      body: 'WiFi 6 serves 20 devices on the 2.4 GHz band and 28 on 5 GHz. The whole group shares one DOCK and everyone is online.',
    },
    'dock-day': {
      title: 'One charge, 9 hours nonstop',
      body: 'The 5,400 mAh battery stays with you through the whole working day. High-speed data is unlimited, so use as much as you like.',
    },
    'dock-home': {
      title: 'Set it down and it charges',
      body: 'The cradle charges the device and holds it steady, while the screen becomes a desk clock. A full charge takes about 2 hours 20 minutes at its fastest. The 1 Gbps LAN port at the back is for your computer.',
    },
    'dock-trial': {
      title: '3-day free trial',
      days: [
        { name: 'Day 1', text: 'Set it on the cradle and share 5G with the whole family.' },
        { name: 'Day 2', text: 'Take it to work and share it with your team.' },
        {
          name: 'Day 3',
          text: 'Use it on the go and at your favorite café. Love it? Keep it. If not, SKY MOBILE refunds 100% of the device price.',
        },
      ],
    },
    'dock-care': {
      title: '12-month warranty',
      body: 'If the device is faulty in the first month, we replace it one for one. Need help? Message us in the chat on this site and the SKY MOBILE team will answer in English.',
    },
    'dock-price': { title: '' },
  },
  parts: {
    l13: [
      {
        name: 'Lights',
        text: 'Three lights on the front show the signal, network mode and connection. A green STATUS light means you’re online.',
      },
      {
        name: 'WPS button',
        text: 'Hold it for 3 seconds to copy the WiFi name and password from an old router with WPS. Your devices reconnect by themselves, with nothing to retype.',
      },
      {
        name: 'LAN ports',
        text: 'One 2.5 Gbps port and one 1 Gbps port, for a steady wired connection.',
      },
      {
        name: 'NFC tap',
        text: 'Tap an Android phone on the mark on top of the router to join the WiFi. No password to type.',
      },
      { name: 'SIM slot', text: 'The nano SIM sits neatly behind a cover on the base.' },
    ],
    dock: [
      {
        name: 'Screen',
        text: 'The 2.4-inch touchscreen clearly shows the signal, battery, number of connected devices and a QR code for joining the WiFi.',
      },
      {
        name: 'Power button',
        text: 'Press lightly to wake the screen, or hold for about 3 seconds to open the power menu.',
      },
      {
        name: 'USB‑C port',
        text: 'On the go, charge directly with a USB‑C cable. No need to bring the cradle.',
      },
      { name: 'SIM tray', text: 'Takes a nano SIM and opens easily with the SIM tool in the box.' },
    ],
  },
  partsLabel: 'Choose a part to see up close',
  turnHint: 'Drag sideways to turn it',
  stageLabel: '3D model, drag sideways to turn it',
  scrollHint: 'Swipe up to explore',
  noStage: 'This phone can’t show the 3D model yet. You can still read the introduction below.',
  tags: {
    tall: '20.7 cm',
    wide: '10 cm',
    deep: '10 cm',
    day: 'Day {n}',
    dayHour: 'Day {n}, {h}:00',
    month: 'Month {n}',
    hours: 'In use: {n} h',
    charge: 'Charging {n}%',
    connected: 'Online',
    connecting: 'Connecting',
    signalGood: 'Strong signal',
    signalSearch: 'Finding a signal',
    dockGood: '5G, full signal',
    dockSearch: 'Finding a signal',
  },
  phone: {
    scan: 'Join DOCK WiFi',
    joined: 'WiFi connected',
    mom: 'Mom',
    input: 'Type a message',
    chatL13: [
      ['How do I connect', 'my TV to WiFi?'],
      ['Just pick L13 in', 'the TV’s WiFi list'],
      ['It works now,', 'thank you!'],
    ],
    chatDock: [
      ['Can I take the DOCK', 'to Osaka?'],
      ['Yes! Turn it on', 'and you’re online'],
      ['So handy,', 'thank you!'],
    ],
  },
  price: {
    withFirst: 'Get started for {first}',
    whole: '{n} full months for {price}',
    plain: 'Choose how to pay',
    keep: ['Unlimited high-speed data', '3-day free trial', '12-month warranty'],
  },
};
