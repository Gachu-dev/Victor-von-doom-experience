export default async function directive({ ui }) {
  await ui.say(
    ['The multiverse is fracturing. Mercy will not hold it. Pretenders cannot.'],
    {
      speaker: 'DOOM',
      header: 'CASTLE DOOM // THE DIRECTIVE',
      redFrom: 0,
      redTo: 0.15,
    }
  );
  await ui.say(
    ['I will burn the broken branches until one stable world remains.'],
    {
      speaker: 'DOOM',
      redFrom: 0.15,
      redTo: 0.3,
    }
  );
  await ui.say(
    ['To rewrite reality, I need power that breaks every law. I begin with Chaos Magic.'],
    {
      speaker: 'DOOM',
      redFrom: 0.3,
      redTo: 0.45,
    }
  );
  return true;
}
