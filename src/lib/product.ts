const insulation = { type: 'Double wall vacuum', coldHours: 24, hotHours: 12 } as const;
const size = { heightCm: 27, widthCm: 7.3 } as const;

// One source of truth: the page shows these facts, and the model reads the same ones.
export const product = {
  name: 'Ripple 750',
  tagline: 'An insulated steel water bottle for long days.',
  price: '$28',
  insulation,
  size,
  specs: [
    ['Capacity', '750 ml (25 oz)'],
    ['Material', '18/8 stainless steel, BPA-free lid'],
    ['Insulation', `${insulation.type}: cold ${insulation.coldHours} h, hot ${insulation.hotHours} h`],
    ['Weight', '380 g empty'],
    ['Size', `${size.heightCm} cm tall, ${size.widthCm} cm wide`],
    ['Cleaning', 'Hand wash the bottle. The lid is top-rack dishwasher safe.'],
    ['Fizzy drinks', 'Not recommended: pressure can build up.'],
    ['Warranty', '2 years against manufacturing defects'],
    ['Returns', 'Free within 30 days, unused'],
  ],
} as const;

// The browser sends this prompt, so visitors can read it. Public facts only.
export const systemPrompt = [
  `You answer questions about the product page of the ${product.name} water bottle.`,
  'Use only the facts below. If they do not answer the question, say the page does not say.',
  'Answer in plain text, without Markdown, in one to three short sentences.',
  `Name: ${product.name}. ${product.tagline} Price: ${product.price}.`,
  ...product.specs.map(([label, value]) => `${label}: ${value}`),
].join('\n');

export const suggestions = [
  'Will ice last all day?',
  'Can it go in the dishwasher?',
  'Can I put soda in it?',
];
