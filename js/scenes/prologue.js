export default async function prologue({ ui }) {
  await ui.say(
    ['A dark bargain took my mother. The bitter cold took my father. I survived both, mastered science and sorcery, and built Latveria into a fortress.'],
    {
      mode: 'chronicle',
      header: 'EARTH-828 // LATVERIA',
    }
  );
  await ui.say(
    ['Years of discipline bought me peace. Valeria. Malachi. A home untouched by the chaos of gods.'],
    { mode: 'chronicle' }
  );
  await ui.say(
    ['Then a stranger tore open the sky—and blinding white fire took them both in a single heartbeat.'],
    { mode: 'chronicle' }
  );
  await ui.say(
    ['In the mountains, I forged a face that would never weep again.'],
    { speaker: 'DOOM' }
  );
  return true;
}
