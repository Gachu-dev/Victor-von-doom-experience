export default async function prologue({ ui }) {
  await ui.say([
    'Latveria. A dark bargain took my mother. The cold took my father.',
    'Years of work bought me peace. Valeria. Malachi. Home.',
    'Then a stranger tore open the sky, and white fire took them both.',
    'In the mountains I forged a face that would never weep again.',
  ]);
  return true;
}
