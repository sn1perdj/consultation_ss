export interface DeviInfo {
  name: string;
  hindiName: string;
  number: number;
  image: string;
  essence: string;
  description: string;
}

const deviCatalog: Array<[string, string, string, string]> = [
  ['Amrita', 'अमृता', 'Nectar of Immortality', 'Embodiment of pure renewal, vitality, and timeless inner nourishment.'],
  ['Manda', 'मंदा', 'Serene Grace', 'Carries gentle steadiness, patience, and soothing calm to the mind.'],
  ['Pusha', 'पूषा', 'Divine Nourisher', 'Sustains growth, warmth, and inner strength along the spiritual path.'],
  ['Tushti', 'तुष्टि', 'Contentment', 'Awakens deep gratitude, fulfillment, and peaceful acceptance within.'],
  ['Pushti', 'पुष्टि', 'Flourishing Energy', 'Supports holistic wellbeing, resilience, and harmonious abundance.'],
  ['Rati', 'रति', 'Sacred Joy', 'Radiates devotion, love, and heartfelt delight in conscious living.'],
  ['Dhriti', 'धृति', 'Steadfast Resolve', 'Cultivates unwavering focus, composure, and inner equilibrium.'],
  ['Shashini', 'शशिनी', 'Lunar Radiance', 'Reflects cool meditative clarity and luminous tranquility of awareness.'],
  ['Chandrika', 'चंद्रिका', 'Moonlight', 'Illuminates subtle perception with gentle, clarifying inner light.'],
  ['Kanti', 'कांति', 'Luminous Aura', 'Brings refined brilliance, grace, and harmonious presence.'],
  ['Jyotsna', 'ज्योत्स्ना', 'Soft Glow', 'Disperses heaviness and guides seekers toward quiet awakening.'],
  ['Shri', 'श्री', 'Auspicious Abundance', 'Represents spiritual richness, beauty, and balanced prosperity.'],
  ['Priti', 'प्रीति', 'Warm Affection', 'Deepens compassion, harmony, and heartfelt connection with all.'],
  ['Angada', 'अंगदा', 'Protective Grace', 'Bestows poised dignity, strength, and gentle energetic protection.'],
  ['Purna', 'पूर्णा', 'Wholeness', 'Awakens the sense of completeness, integration, and inner unity.'],
  ['Purnamrita', 'पूर्णामृता', 'Full Nectar', 'The culmination of the lunar cycle — boundless bliss, wisdom, and peace.'],
];

export const devis: DeviInfo[] = deviCatalog.map(([name, hindiName, essence, description], index) => ({
  name,
  hindiName,
  number: index + 1,
  image: `/resources/${index + 1}. ${name}.png`,
  essence,
  description,
}));
