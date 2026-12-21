const deviCatalog: Array<[string, string]> = [
  ['Amrita', 'अमृता'],
  ['Manda', 'मंदा'],
  ['Pusha', 'पूषा'],
  ['Tushti', 'तुष्टि'],
  ['Pushti', 'पुष्टि'],
  ['Rati', 'रति'],
  ['Dhriti', 'धृति'],
  ['Shashini', 'शशिनी'],
  ['Chandrika', 'चंद्रिका'],
  ['Kanti', 'कांति'],
  ['Jyotsna', 'ज्योत्स्ना'],
  ['Shri', 'श्री'],
  ['Priti', 'प्रीति'],
  ['Angada', 'अंगदा'],
  ['Purna', 'पूर्णा'],
  ['Purnamrita', 'पूर्णामृता'],
];

export const devis = deviCatalog.map(([name, hindiName], index) => ({
  name,
  hindiName,
  number: index + 1,
  image: `/resources/${index + 1}. ${name}.png`,
}));
